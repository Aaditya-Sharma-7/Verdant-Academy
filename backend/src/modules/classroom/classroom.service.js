const mongoose = require("mongoose");
const Course = require("../../models/Course.model");
const Lesson = require("../../models/Lesson.model");
const Enrollment = require("../../models/Enrollment.model");
const ClassroomPost = require("../../models/ClassroomPost.model");
const StudyMaterial = require("../../models/StudyMaterial.model");
const lessonsService = require("../lessons/lessons.service");
const ApiError = require("../../utils/apiError");
const { USER_ROLES, COURSE_STATUS, LESSON_TYPE } = require("../../config/constants.config");
const { detectVideoProvider } = require("./classroom.validation");

/**
 * Resolve Course by ObjectId or slug
 */
async function resolveCourse(courseIdOrSlug) {
  const raw = String(courseIdOrSlug || "").trim();
  if (!raw) {
    throw ApiError.badRequest("Course identifier is required.");
  }

  const query = mongoose.Types.ObjectId.isValid(raw)
    ? { _id: raw }
    : { slug: raw.toLowerCase() };

  const course = await Course.findOne(query)
    .populate("instructor", "name email avatar headline")
    .populate("category", "name slug");

  if (!course) {
    throw ApiError.notFound("Course not found.");
  }

  return course;
}

/**
 * Verify that user is Admin or the owning Instructor of the course
 */
function assertCourseManager(course, user) {
  if (!user) {
    throw ApiError.unauthorized("Authentication required.");
  }
  if (user.role === USER_ROLES.ADMIN) {
    return true;
  }
  const instId = course.instructor?._id?.toString() || course.instructor?.toString();
  if (user.role === USER_ROLES.INSTRUCTOR && instId === user._id.toString()) {
    return true;
  }
  throw ApiError.forbidden(
    "You do not have permission to manage classroom content for this course."
  );
}

/**
 * Verify that user has read access to this course's classroom
 */
async function assertClassroomReadAccess(course, user) {
  if (!user) {
    throw ApiError.unauthorized("Authentication required to enter the classroom.");
  }

  if (user.role === USER_ROLES.ADMIN) {
    return { accessRole: "admin", isManager: true, enrollment: null };
  }

  const instId = course.instructor?._id?.toString() || course.instructor?.toString();
  if (user.role === USER_ROLES.INSTRUCTOR && instId === user._id.toString()) {
    return { accessRole: "instructor", isManager: true, enrollment: null };
  }

  if (course.status !== COURSE_STATUS.PUBLISHED) {
    throw ApiError.forbidden("This course classroom is not currently published.");
  }

  const enrollment = await Enrollment.findOne({
    student: user._id,
    course: course._id,
    status: { $in: ["active", "completed"] },
  });

  if (!enrollment) {
    throw ApiError.forbidden(
      "You must be enrolled in this course to access its classroom."
    );
  }

  return { accessRole: "student", isManager: false, enrollment };
}

function mapRecordedClass(lesson) {
  const status = lesson.status || (lesson.isPublished === false ? "draft" : "published");
  return {
    id: lesson._id.toString(),
    courseId: lesson.course.toString(),
    title: lesson.title,
    description: lesson.description || "",
    topic: lesson.topic || lesson.sectionTitle || "Recorded Classes",
    thumbnail: lesson.thumbnail || "",
    videoUrl: lesson.videoUrl || "",
    videoProvider: lesson.videoProvider || "none",
    videoPublicId: lesson.videoPublicId || "",
    duration: lesson.duration || "10m",
    durationMinutes: lesson.durationMinutes || 10,
    recordedAt: lesson.recordedAt || lesson.createdAt,
    status,
    isPublished: status === "published",
    createdAt: lesson.createdAt,
    updatedAt: lesson.updatedAt,
  };
}

function mapPost(post, currentUserId = null) {
  const now = new Date();
  const isExpired =
    post.kind === "notice" &&
    Boolean(post.expiresAt) &&
    new Date(post.expiresAt) <= now;
  const readByIds = Array.isArray(post.readBy)
    ? post.readBy.map((id) => id.toString())
    : [];
  const isRead = currentUserId
    ? readByIds.includes(currentUserId.toString())
    : true;

  return {
    id: post._id.toString(),
    courseId: post.course.toString(),
    kind: post.kind,
    title: post.title,
    description: post.description,
    isImportant: Boolean(post.isImportant),
    attachment: post.attachment?.url ? post.attachment : null,
    publishDate: post.publishDate || post.createdAt,
    expiresAt: post.expiresAt || null,
    isExpired,
    status: post.status || "published",
    isUnread: !isRead,
    author: post.author
      ? {
          id: post.author._id ? post.author._id.toString() : post.author.toString(),
          name: post.author.name || "Instructor",
          email: post.author.email || "",
          avatar: post.author.avatar || "",
          role: post.author.role || "instructor",
        }
      : null,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}

function mapMaterial(mat) {
  return {
    id: mat._id.toString(),
    courseId: mat.course.toString(),
    title: mat.title,
    description: mat.description || "",
    topic: mat.topic || "General",
    fileUrl: mat.fileUrl,
    publicId: mat.publicId || "",
    fileType: mat.fileType || "pdf",
    fileSize: mat.fileSize || 0,
    status: mat.status || "published",
    uploadedBy: mat.uploadedBy
      ? {
          id: mat.uploadedBy._id
            ? mat.uploadedBy._id.toString()
            : mat.uploadedBy.toString(),
          name: mat.uploadedBy.name || "Instructor",
          role: mat.uploadedBy.role || "instructor",
        }
      : null,
    createdAt: mat.createdAt,
    updatedAt: mat.updatedAt,
  };
}

/**
 * Retrieve complete Classroom data for a course
 */
async function getCourseClassroom(courseIdOrSlug, user) {
  const course = await resolveCourse(courseIdOrSlug);
  const { accessRole, isManager, enrollment } = await assertClassroomReadAccess(
    course,
    user
  );

  const lessonQuery = {
    course: course._id,
    type: LESSON_TYPE.VIDEO,
  };
  const postQuery = { course: course._id };
  const materialQuery = { course: course._id };

  if (!isManager) {
    lessonQuery.isPublished = true;
    lessonQuery.status = { $nin: ["draft", "archived"] };
    postQuery.status = "published";
    materialQuery.status = "published";
  }

  const [lessons, posts, materials] = await Promise.all([
    Lesson.find(lessonQuery).sort({ recordedAt: -1, createdAt: -1 }).lean(),
    ClassroomPost.find(postQuery)
      .populate("author", "name email avatar role")
      .sort({ isImportant: -1, publishDate: -1, createdAt: -1 })
      .lean(),
    StudyMaterial.find(materialQuery)
      .populate("uploadedBy", "name role")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const recordedClasses = lessons.map(mapRecordedClass);
  const announcements = posts
    .filter((p) => p.kind === "announcement")
    .map((p) => mapPost(p, user._id));
  const notices = posts
    .filter((p) => p.kind === "notice")
    .map((p) => mapPost(p, user._id));
  const studyMaterials = materials.map(mapMaterial);

  const unreadAnnouncementCount = announcements.filter((a) => a.isUnread).length;
  const activeNoticesCount = notices.filter((n) => !n.isExpired).length;

  return {
    accessRole,
    isManager,
    course: {
      id: course._id.toString(),
      title: course.title,
      slug: course.slug,
      subtitle: course.subtitle || "",
      description: course.description || "",
      thumbnail: course.thumbnail || "",
      status: course.status,
      level: course.level,
      startDate: course.startDate || null,
      expiresAt: course.expiresAt || null,
      categoryName: course.category?.name || "General",
      instructor: course.instructor
        ? {
            id: course.instructor._id?.toString(),
            name: course.instructor.name,
            email: course.instructor.email,
            avatar: course.instructor.avatar || "",
            headline: course.instructor.headline || "",
          }
        : null,
    },
    enrollment: enrollment
      ? {
          id: enrollment._id.toString(),
          enrolledAt: enrollment.enrolledAt,
          expiresAt: enrollment.expiresAt || course.expiresAt || null,
          progressPercent: enrollment.progressPercent || 0,
          status: enrollment.status,
        }
      : null,
    stats: {
      recordedClassesCount: recordedClasses.length,
      announcementsCount: announcements.length,
      unreadAnnouncementCount,
      noticesCount: notices.length,
      activeNoticesCount,
      studyMaterialsCount: studyMaterials.length,
    },
    recordedClasses,
    announcements,
    notices,
    studyMaterials,
  };
}

/**
 * Recorded Classes CRUD (Reuses Lesson model)
 */
async function createRecordedClass(courseIdOrSlug, data, user) {
  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const status = (data.status || "published").toLowerCase();
  const topic = (data.topic || data.sectionTitle || "Recorded Classes").trim();
  const videoUrl = String(data.videoUrl || "").trim();
  const videoProvider = data.videoProvider || detectVideoProvider(videoUrl);

  const countInSection = await Lesson.countDocuments({
    course: course._id,
    sectionTitle: topic,
  });

  const lesson = await Lesson.create({
    course: course._id,
    sectionTitle: topic,
    topic,
    title: data.title.trim(),
    description: (data.description || "").trim(),
    type: LESSON_TYPE.VIDEO,
    videoUrl,
    videoProvider,
    videoPublicId: data.videoPublicId || "",
    thumbnail: (data.thumbnail || course.thumbnail || "").trim(),
    duration: (data.duration || "10m").trim(),
    durationMinutes: Number(data.durationMinutes) || 10,
    recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
    status,
    isPublished: status === "published",
    order: countInSection,
    createdBy: user._id,
  });

  await lessonsService.syncCourseCurriculum(course._id);
  return mapRecordedClass(lesson);
}

async function updateRecordedClass(courseIdOrSlug, lessonId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(lessonId)) {
    throw ApiError.badRequest("Invalid recorded class ID.");
  }

  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const lesson = await Lesson.findOne({ _id: lessonId, course: course._id });
  if (!lesson) {
    throw ApiError.notFound("Recorded class not found in this course.");
  }

  if (data.title !== undefined) lesson.title = data.title.trim();
  if (data.description !== undefined) lesson.description = data.description.trim();
  if (data.topic !== undefined) {
    lesson.topic = data.topic.trim() || "Recorded Classes";
    lesson.sectionTitle = lesson.topic;
  }
  if (data.videoUrl !== undefined) {
    lesson.videoUrl = data.videoUrl.trim();
    lesson.videoProvider = data.videoProvider || detectVideoProvider(lesson.videoUrl);
  }
  if (data.videoPublicId !== undefined) lesson.videoPublicId = data.videoPublicId;
  if (data.thumbnail !== undefined) lesson.thumbnail = data.thumbnail.trim();
  if (data.duration !== undefined) lesson.duration = data.duration.trim();
  if (data.durationMinutes !== undefined) lesson.durationMinutes = Number(data.durationMinutes) || 0;
  if (data.recordedAt !== undefined) lesson.recordedAt = new Date(data.recordedAt);
  if (data.status !== undefined) {
    lesson.status = data.status.toLowerCase();
    lesson.isPublished = lesson.status === "published";
  }

  await lesson.save();
  await lessonsService.syncCourseCurriculum(course._id);
  return mapRecordedClass(lesson);
}

async function deleteRecordedClass(courseIdOrSlug, lessonId, user) {
  if (!mongoose.Types.ObjectId.isValid(lessonId)) {
    throw ApiError.badRequest("Invalid recorded class ID.");
  }

  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const lesson = await Lesson.findOneAndDelete({ _id: lessonId, course: course._id });
  if (!lesson) {
    throw ApiError.notFound("Recorded class not found in this course.");
  }

  await lessonsService.syncCourseCurriculum(course._id);
  return { message: "Recorded class deleted successfully." };
}

/**
 * Classroom Announcements & Notices CRUD
 */
async function createPost(courseIdOrSlug, data, user) {
  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const post = await ClassroomPost.create({
    course: course._id,
    kind: data.kind.toLowerCase(),
    title: data.title.trim(),
    description: data.description.trim(),
    author: user._id,
    isImportant: Boolean(data.isImportant),
    attachment: data.attachment && data.attachment.url ? data.attachment : undefined,
    publishDate: data.publishDate ? new Date(data.publishDate) : new Date(),
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
    status: (data.status || "published").toLowerCase(),
    readBy: [user._id],
  });

  const populated = await ClassroomPost.findById(post._id).populate(
    "author",
    "name email avatar role"
  );
  return mapPost(populated, user._id);
}

async function updatePost(courseIdOrSlug, postId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw ApiError.badRequest("Invalid post ID.");
  }

  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const post = await ClassroomPost.findOne({ _id: postId, course: course._id });
  if (!post) {
    throw ApiError.notFound("Classroom post not found.");
  }

  if (data.title !== undefined) post.title = data.title.trim();
  if (data.description !== undefined) post.description = data.description.trim();
  if (data.isImportant !== undefined) post.isImportant = Boolean(data.isImportant);
  if (data.attachment !== undefined) {
    post.attachment = data.attachment && data.attachment.url
      ? data.attachment
      : { title: "", url: "", publicId: "", fileType: "" };
  }
  if (data.publishDate !== undefined) post.publishDate = new Date(data.publishDate);
  if (data.expiresAt !== undefined) {
    post.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
  }
  if (data.status !== undefined) post.status = data.status.toLowerCase();

  await post.save();
  const populated = await ClassroomPost.findById(post._id).populate(
    "author",
    "name email avatar role"
  );
  return mapPost(populated, user._id);
}

async function deletePost(courseIdOrSlug, postId, user) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw ApiError.badRequest("Invalid post ID.");
  }

  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const deleted = await ClassroomPost.findOneAndDelete({
    _id: postId,
    course: course._id,
  });
  if (!deleted) {
    throw ApiError.notFound("Classroom post not found.");
  }

  return { message: `${deleted.kind === "notice" ? "Notice" : "Announcement"} deleted successfully.` };
}

async function markPostAsRead(courseIdOrSlug, postId, user) {
  if (!mongoose.Types.ObjectId.isValid(postId)) {
    throw ApiError.badRequest("Invalid post ID.");
  }

  const course = await resolveCourse(courseIdOrSlug);
  await assertClassroomReadAccess(course, user);

  await ClassroomPost.findOneAndUpdate(
    { _id: postId, course: course._id },
    { $addToSet: { readBy: user._id } }
  );

  return { markedRead: true };
}

/**
 * Study Materials CRUD
 */
async function createMaterial(courseIdOrSlug, data, user) {
  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const mat = await StudyMaterial.create({
    course: course._id,
    title: data.title.trim(),
    description: (data.description || "").trim(),
    topic: (data.topic || "General").trim(),
    fileUrl: data.fileUrl.trim(),
    publicId: data.publicId || "",
    fileType: (data.fileType || "pdf").trim().toLowerCase(),
    fileSize: Number(data.fileSize) || 0,
    status: (data.status || "published").toLowerCase(),
    uploadedBy: user._id,
  });

  const populated = await StudyMaterial.findById(mat._id).populate(
    "uploadedBy",
    "name role"
  );
  return mapMaterial(populated);
}

async function updateMaterial(courseIdOrSlug, materialId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(materialId)) {
    throw ApiError.badRequest("Invalid study material ID.");
  }

  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const mat = await StudyMaterial.findOne({ _id: materialId, course: course._id });
  if (!mat) {
    throw ApiError.notFound("Study material not found.");
  }

  if (data.title !== undefined) mat.title = data.title.trim();
  if (data.description !== undefined) mat.description = data.description.trim();
  if (data.topic !== undefined) mat.topic = data.topic.trim() || "General";
  if (data.fileUrl !== undefined) mat.fileUrl = data.fileUrl.trim();
  if (data.publicId !== undefined) mat.publicId = data.publicId;
  if (data.fileType !== undefined) mat.fileType = data.fileType.trim().toLowerCase();
  if (data.fileSize !== undefined) mat.fileSize = Number(data.fileSize) || 0;
  if (data.status !== undefined) mat.status = data.status.toLowerCase();

  await mat.save();
  const populated = await StudyMaterial.findById(mat._id).populate(
    "uploadedBy",
    "name role"
  );
  return mapMaterial(populated);
}

async function deleteMaterial(courseIdOrSlug, materialId, user) {
  if (!mongoose.Types.ObjectId.isValid(materialId)) {
    throw ApiError.badRequest("Invalid study material ID.");
  }

  const course = await resolveCourse(courseIdOrSlug);
  assertCourseManager(course, user);

  const deleted = await StudyMaterial.findOneAndDelete({
    _id: materialId,
    course: course._id,
  });
  if (!deleted) {
    throw ApiError.notFound("Study material not found.");
  }

  return { message: "Study material deleted successfully." };
}

module.exports = {
  resolveCourse,
  assertClassroomReadAccess,
  assertCourseManager,
  getCourseClassroom,
  createRecordedClass,
  updateRecordedClass,
  deleteRecordedClass,
  createPost,
  updatePost,
  deletePost,
  markPostAsRead,
  createMaterial,
  updateMaterial,
  deleteMaterial,
};
