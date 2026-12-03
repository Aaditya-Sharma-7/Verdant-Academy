const mongoose = require("mongoose");
const Lesson = require("../../models/Lesson.model");
const Course = require("../../models/Course.model");
const Enrollment = require("../../models/Enrollment.model");
const cloudinaryService = require("../../services/cloudinary.service");
const ApiError = require("../../utils/apiError");
const { USER_ROLES, COURSE_STATUS } = require("../../config/constants.config");
const {
  validateCreateLesson,
  validateUpdateLesson,
  validateReorderLessons,
} = require("./lessons.validation");

class LessonsService {
  /**
   * Helper to verify if user is course owner or admin
   */
  checkCourseWritePermission(course, user) {
    if (!user) {
      throw ApiError.unauthorized("Authentication required");
    }

    if (user.role === USER_ROLES.ADMIN) {
      return true;
    }

    if (
      user.role === USER_ROLES.INSTRUCTOR &&
      course.instructor.toString() === user._id.toString()
    ) {
      return true;
    }

    throw ApiError.forbidden(
      "You do not have permission to manage lessons for this course"
    );
  }

  /**
   * Synchronize normalized lessons into Course embedded curriculum without discarding
   * unmigrated embedded lessons or legacy lesson IDs.
   */
  async syncCourseCurriculum(courseId) {
    const [existingCourse, allLessons] = await Promise.all([
      Course.findById(courseId).select("curriculum").lean(),
      Lesson.find({ course: courseId })
        .sort({
          sectionOrder: 1,
          order: 1,
          createdAt: 1,
        })
        .lean(),
    ]);

    const publishedLessons = allLessons.filter(
      (lesson) => lesson.isPublished !== false && lesson.status !== "draft"
    );

    const sectionsMap = new Map();
    const migratedIds = new Set();

    for (const lesson of publishedLessons) {
      const effectiveId =
        typeof lesson.legacyId === "string" && lesson.legacyId.trim()
          ? lesson.legacyId.trim()
          : lesson._id.toString();

      migratedIds.add(effectiveId);
      migratedIds.add(lesson._id.toString());

      const secTitle = lesson.sectionTitle || "Module 1: Getting Started";
      if (!sectionsMap.has(secTitle)) {
        sectionsMap.set(secTitle, {
          id: `sec-${sectionsMap.size + 1}`,
          title: secTitle,
          lessons: [],
        });
      }

      const section = sectionsMap.get(secTitle);
      if (!section.lessons.some((item) => item.id === effectiveId)) {
        section.lessons.push({
          id: effectiveId,
          title: lesson.title,
          duration: lesson.duration,
          durationMinutes: lesson.durationMinutes,
          isFreePreview: Boolean(lesson.isFreePreview),
          description: lesson.description || "",
        });
      }
    }

    // Also exclude staged/draft Lesson legacyIds so they don't appear twice or get re-added
    for (const lesson of allLessons) {
      if (typeof lesson.legacyId === "string" && lesson.legacyId.trim()) {
        migratedIds.add(lesson.legacyId.trim());
      }
      migratedIds.add(lesson._id.toString());
    }

    // Merge unmigrated embedded lessons from existing Course.curriculum
    const existingCurriculum = Array.isArray(existingCourse?.curriculum)
      ? existingCourse.curriculum
      : [];

    for (const embSection of existingCurriculum) {
      const secTitle = embSection?.title || "Module 1: Getting Started";
      const embLessons = Array.isArray(embSection?.lessons)
        ? embSection.lessons
        : [];

      const unmigratedLessons = embLessons.filter(
        (l) => l && l.id && !migratedIds.has(String(l.id))
      );

      if (unmigratedLessons.length === 0) continue;

      if (!sectionsMap.has(secTitle)) {
        sectionsMap.set(secTitle, {
          id: embSection.id || `sec-${sectionsMap.size + 1}`,
          title: secTitle,
          lessons: [],
        });
      }

      const targetSection = sectionsMap.get(secTitle);
      for (const l of unmigratedLessons) {
        const lid = String(l.id);
        if (!targetSection.lessons.some((item) => item.id === lid)) {
          migratedIds.add(lid);
          targetSection.lessons.push({
            id: lid,
            title: l.title,
            duration: l.duration || "10m",
            durationMinutes: Number(l.durationMinutes) || 0,
            isFreePreview: Boolean(l.isFreePreview),
            description: l.description || "",
          });
        }
      }
    }

    const curriculum = Array.from(sectionsMap.values());
    let totalLessons = 0;
    let totalMinutes = 0;

    for (const sec of curriculum) {
      for (const l of sec.lessons) {
        totalLessons += 1;
        totalMinutes += Number(l.durationMinutes) || 0;
      }
    }

    const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
    const durationLabel =
      totalMinutes > 0
        ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`
        : "";

    await Course.findByIdAndUpdate(courseId, {
      curriculum,
      lessonsCount: totalLessons,
      durationHours: totalHours,
      durationLabel,
    });
  }

  /**
   * Trigger Option A re-approval workflow if an instructor modifies lessons on a published course
   */
  async handlePublishedCourseLessonChange(course, user) {
    if (user.role !== USER_ROLES.ADMIN && course.status === COURSE_STATUS.PUBLISHED) {
      course.status = COURSE_STATUS.PENDING_APPROVAL;
      if (!course.approvalMetadata) {
        course.approvalMetadata = {};
      }
      course.approvalMetadata.submittedAt = new Date();
      course.approvalMetadata.reviewedAt = null;
      await course.save();
    }
  }

  /**
   * Create a new lesson for a course
   */
  async createLesson(courseId, data, user) {
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest("Invalid course ID");
    }

    const course = await Course.findById(courseId);
    if (!course) {
      throw ApiError.notFound("Course not found");
    }

    this.checkCourseWritePermission(course, user);
    const validatedData = validateCreateLesson(data);

    if (validatedData.legacyId) {
      const existingLegacy = await Lesson.findOne({
        course: courseId,
        legacyId: validatedData.legacyId,
      }).lean();
      if (existingLegacy) {
        throw ApiError.conflict(
          `A lesson with legacyId '${validatedData.legacyId}' already exists in this course`
        );
      }
    }

    const isStagedDraft =
      validatedData.isPublished === false || data.status === "draft";

    // Auto-calculate order if not supplied
    const countInSection = await Lesson.countDocuments({
      course: courseId,
      sectionTitle: validatedData.sectionTitle,
    });

    const lesson = await Lesson.create({
      ...validatedData,
      isPublished: isStagedDraft ? false : true,
      status: isStagedDraft ? "draft" : "published",
      course: course._id,
      createdBy: user._id,
      order: data.order !== undefined ? Number(data.order) : countInSection,
    });

    // Synchronize course curriculum and duration stats
    await this.syncCourseCurriculum(course._id);

    // Enforce re-approval workflow if course was published and lesson is not staged as draft
    if (!isStagedDraft) {
      await this.handlePublishedCourseLessonChange(course, user);
    }

    return lesson;
  }

  /**
   * Get all lessons for a course, with conditional redaction of protected media and draft course isolation
   */
  async getCourseLessons(courseId, currentUser = null) {
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest("Invalid course ID");
    }

    const course = await Course.findById(courseId);
    if (!course) {
      throw ApiError.notFound("Course not found");
    }

    // Draft isolation: unpublished courses are only visible to Admin or the owning Instructor
    const isOwner =
      currentUser &&
      currentUser.role === USER_ROLES.INSTRUCTOR &&
      course.instructor.toString() === currentUser._id.toString();
    const isAdmin = currentUser && currentUser.role === USER_ROLES.ADMIN;

    if (course.status !== COURSE_STATUS.PUBLISHED && !isAdmin && !isOwner) {
      throw ApiError.notFound("Course not found");
    }

    // Determine if viewer has privileged access
    let hasFullAccess = false;
    if (currentUser) {
      if (isAdmin || isOwner) {
        hasFullAccess = true;
      } else if (currentUser.role === USER_ROLES.STUDENT) {
        const enrollment = await Enrollment.findOne({
          student: currentUser._id,
          course: course._id,
          status: "active",
        });
        if (enrollment) {
          hasFullAccess = true;
        }
      }
    }

    const lessons = await Lesson.find({ course: courseId }).sort({
      sectionOrder: 1,
      order: 1,
      createdAt: 1,
    });

    if (hasFullAccess) {
      if (isAdmin || isOwner) {
        return lessons;
      }
      // Enrolled students only see published lessons (hide unapproved staged lessons)
      return lessons.filter(
        (l) => l.isPublished !== false && l.status !== "draft"
      );
    }

    // Redact protected media content for non-enrolled users and non-previews
    return lessons
      .filter((l) => l.isPublished !== false && l.status !== "draft")
      .map((l) => {
        const obj = l.toObject();
        if (!obj.isFreePreview) {
          delete obj.videoUrl;
          delete obj.videoPublicId;
          delete obj.articleContent;
          delete obj.resources;
        }
        return obj;
      });
  }

  /**
   * Get a single lesson by ID with strict access control and draft isolation
   */
  async getLessonById(lessonId, currentUser = null) {
    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
      throw ApiError.badRequest("Invalid lesson ID");
    }

    const lesson = await Lesson.findById(lessonId).populate("course");
    if (!lesson || !lesson.course) {
      throw ApiError.notFound("Lesson not found");
    }

    const course = lesson.course;
    const isOwner =
      currentUser &&
      currentUser.role === USER_ROLES.INSTRUCTOR &&
      course.instructor.toString() === currentUser._id.toString();
    const isAdmin = currentUser && currentUser.role === USER_ROLES.ADMIN;

    // Draft isolation: lessons (even free preview) of unpublished courses or unapproved staged lessons cannot be accessed by public/students
    if (course.status !== COURSE_STATUS.PUBLISHED && !isAdmin && !isOwner) {
      throw ApiError.notFound("Lesson not found");
    }

    if (
      (lesson.isPublished === false || lesson.status === "draft") &&
      !isAdmin &&
      !isOwner
    ) {
      throw ApiError.notFound("Lesson not found");
    }

    // Free preview lessons of published courses can be accessed by everyone
    if (lesson.isFreePreview) {
      return lesson;
    }

    // Non-preview lessons require authentication and enrollment or ownership
    if (!currentUser) {
      throw ApiError.unauthorized("Authentication required to access this lesson");
    }

    if (isAdmin || isOwner) {
      return lesson;
    }

    if (currentUser.role === USER_ROLES.STUDENT) {
      const enrollment = await Enrollment.findOne({
        student: currentUser._id,
        course: course._id,
        status: "active",
      });
      if (enrollment) {
        return lesson;
      }
    }

    throw ApiError.forbidden("Enrollment required to access this lesson content");
  }

  /**
   * Update an existing lesson
   */
  async updateLesson(lessonId, updateData, user) {
    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
      throw ApiError.badRequest("Invalid lesson ID");
    }

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      throw ApiError.notFound("Lesson not found");
    }

    const course = await Course.findById(lesson.course);
    if (!course) {
      throw ApiError.notFound("Course not found");
    }

    this.checkCourseWritePermission(course, user);
    const sanitized = validateUpdateLesson(updateData);

    // Apply updates
    Object.assign(lesson, sanitized);
    await lesson.save();

    // Re-sync curriculum
    await this.syncCourseCurriculum(course._id);

    // Re-approval workflow if course was published
    await this.handlePublishedCourseLessonChange(course, user);

    return lesson;
  }

  /**
   * Delete a lesson
   */
  async deleteLesson(lessonId, user) {
    if (!mongoose.Types.ObjectId.isValid(lessonId)) {
      throw ApiError.badRequest("Invalid lesson ID");
    }

    const lesson = await Lesson.findById(lessonId);
    if (!lesson) {
      throw ApiError.notFound("Lesson not found");
    }

    const course = await Course.findById(lesson.course);
    if (!course) {
      throw ApiError.notFound("Course not found");
    }

    this.checkCourseWritePermission(course, user);

    // Cleanup video asset from media storage if publicId exists AND not shared by another lesson
    if (lesson.videoPublicId) {
      const isSharedVideo = await Lesson.exists({
        _id: { $ne: lesson._id },
        videoPublicId: lesson.videoPublicId,
      });

      if (!isSharedVideo) {
        await cloudinaryService.deleteAsset(lesson.videoPublicId, "video");
      }
    }

    // Cleanup resources if not shared by another lesson
    if (Array.isArray(lesson.resources)) {
      for (const res of lesson.resources) {
        if (res.publicId) {
          const isSharedResource = await Lesson.exists({
            _id: { $ne: lesson._id },
            "resources.publicId": res.publicId,
          });

          if (!isSharedResource) {
            await cloudinaryService.deleteAsset(res.publicId, "raw");
          }
        }
      }
    }

    await Lesson.findByIdAndDelete(lessonId);

    // Re-sync curriculum
    await this.syncCourseCurriculum(course._id);

    // Re-approval workflow
    await this.handlePublishedCourseLessonChange(course, user);

    return { success: true, deletedId: lessonId };
  }

  /**
   * Reorder lessons within a course
   */
  async reorderLessons(courseId, data, user) {
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest("Invalid course ID");
    }

    const course = await Course.findById(courseId);
    if (!course) {
      throw ApiError.notFound("Course not found");
    }

    this.checkCourseWritePermission(course, user);
    const reorderItems = validateReorderLessons(data);

    // Update each lesson's order and section
    for (const item of reorderItems) {
      if (mongoose.Types.ObjectId.isValid(item.id)) {
        const updateFields = { order: item.order };
        if (item.sectionTitle) updateFields.sectionTitle = item.sectionTitle;
        if (item.sectionOrder !== undefined) updateFields.sectionOrder = item.sectionOrder;

        await Lesson.findOneAndUpdate(
          { _id: item.id, course: courseId },
          { $set: updateFields }
        );
      }
    }

    // Re-sync curriculum
    await this.syncCourseCurriculum(course._id);

    // Re-approval workflow
    await this.handlePublishedCourseLessonChange(course, user);

    const updatedLessons = await Lesson.find({ course: courseId }).sort({
      sectionOrder: 1,
      order: 1,
    });

    return updatedLessons;
  }
}

module.exports = new LessonsService();
