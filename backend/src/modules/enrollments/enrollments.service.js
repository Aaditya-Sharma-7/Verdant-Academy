const mongoose = require("mongoose");
const Enrollment = require("../../models/Enrollment.model");
const Course = require("../../models/Course.model");
const Progress = require("../../models/Progress.model");
const User = require("../../models/User.model");
const notificationsService = require("../notifications/notifications.service");
const env = require("../../config/env.config");
const logger = require("../../utils/logger");
const ApiError = require("../../utils/apiError");
const { COURSE_STATUS, USER_ROLES } = require("../../config/constants.config");
const { formatPaginationMeta } = require("../../utils/pagination");

function validateEnrollmentId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid enrollment ID format: '${id}'`);
  }
}

/**
 * Student: Get personal enrolled courses with progress
 */
async function getMyEnrollments(studentId, { status = "", page = 1, limit = 20 } = {}) {
  const query = { student: studentId };
  if (status && ["active", "completed", "cancelled"].includes(status.toLowerCase())) {
    query.status = status.toLowerCase();
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, enrollments] = await Promise.all([
    Enrollment.countDocuments(query),
    Enrollment.find(query)
      .populate({
        path: "course",
        select: "title slug subtitle thumbnail level duration price instructor category status startDate expiresAt",
        populate: [
          { path: "instructor", select: "name email" },
          { path: "category", select: "name slug" },
        ],
      })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  // Fetch progress for each enrollment to provide complete overview
  const courseIds = enrollments.map((e) => e.course?._id).filter(Boolean);
  const progressDocs = await Progress.find({
    student: studentId,
    course: { $in: courseIds },
  }).lean();

  const progressMap = new Map();
  for (const p of progressDocs) {
    progressMap.set(p.course.toString(), p);
  }

  const enrichedEnrollments = enrollments.map((e) => {
    const courseIdStr = e.course?._id?.toString();
    const progress = progressMap.get(courseIdStr);
    const defaultExpiry = e.enrolledAt
      ? new Date(new Date(e.enrolledAt).setFullYear(new Date(e.enrolledAt).getFullYear() + 1))
      : null;
    return {
      ...e,
      courseStartDate: e.course?.startDate || null,
      expiresAt: e.expiresAt || e.course?.expiresAt || defaultExpiry,
      percent: progress?.percent || e.progressPercent || 0,
      completedLessonsCount: progress?.completedLessons?.length || 0,
      isCourseCompleted: progress?.isCompleted || e.status === "completed",
      lastAccessedAt: progress?.lastAccessedAt || e.lastAccessedAt || e.enrolledAt,
    };
  });

  return {
    enrollments: enrichedEnrollments,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Student: Directly enroll in a 100% free course (price === 0)
 */
async function enrollInFreeCourse(studentId, courseId) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found");
  }

  if (course.status !== COURSE_STATUS.PUBLISHED) {
    throw ApiError.badRequest("Only published courses are open for enrollment");
  }

  if (course.expiresAt && new Date(course.expiresAt) <= new Date()) {
    throw ApiError.badRequest("This course has expired and is no longer open for enrollment");
  }

  if (course.price > 0) {
    throw ApiError.badRequest(
      "This is a paid course. Please complete checkout to enroll."
    );
  }

  const existing = await Enrollment.findOne({
    student: studentId,
    course: courseId,
  });

  if (existing && existing.status === "active") {
    throw ApiError.badRequest("You are already actively enrolled in this course");
  }

  const now = new Date();
  const fallbackExpiry = new Date(now);
  fallbackExpiry.setFullYear(fallbackExpiry.getFullYear() + 1);
  const enrollmentExpiry = course.expiresAt || fallbackExpiry;

  let enrollment;
  if (existing) {
    existing.status = "active";
    existing.enrolledAt = now;
    existing.expiresAt = enrollmentExpiry;
    existing.source = "free";
    await existing.save();
    enrollment = existing;
  } else {
    enrollment = await Enrollment.create({
      student: studentId,
      course: courseId,
      status: "active",
      enrolledAt: now,
      expiresAt: enrollmentExpiry,
      source: "free",
    });

    // Increment enrolled students on course
    await Course.findByIdAndUpdate(courseId, {
      $inc: { studentsCount: 1, enrolledStudents: 1 },
    });
  }

  // Ensure progress record exists
  let progress = await Progress.findOne({ student: studentId, course: courseId });
  if (!progress) {
    progress = await Progress.create({
      student: studentId,
      course: courseId,
      completedLessons: [],
      percent: 0,
    });
  }

  // Dual Notification (In-App + Email) for free enrollment
  const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
  notificationsService.sendNotification({
    recipient: studentId,
    title: "Course Enrollment Confirmed",
    message: `You have successfully enrolled in "${course.title}". Start learning anytime!`,
    type: "Course Update",
    href: `/courses/${courseId}/learn`,
    actionUrl: `${frontendUrl}/courses/${courseId}/learn`,
    actionText: "Start Learning",
  }).catch((err) => {
    logger.warn(`Failed to dispatch enrollment notification: ${err.message}`);
  });

  return {
    enrollment,
    progress,
    message: "Enrolled in free course successfully",
  };
}

/**
 * Check enrollment status for a specific course
 */
async function getEnrollmentStatus(studentId, courseId) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }

  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
  });

  const progress = await Progress.findOne({
    student: studentId,
    course: courseId,
  });

  return {
    isEnrolled: !!enrollment && enrollment.status !== "cancelled",
    status: enrollment?.status || "not_enrolled",
    enrollment: enrollment || null,
    progress: progress || null,
  };
}

/**
 * Instructor / Admin: List students enrolled in a course
 */
async function getCourseEnrolledStudents(courseId, currentUser, { page = 1, limit = 20 } = {}) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw ApiError.notFound("Course not found");
  }

  // Instructor must own the course; Admin can view all
  if (
    currentUser.role === USER_ROLES.INSTRUCTOR &&
    course.instructor.toString() !== currentUser._id.toString()
  ) {
    throw ApiError.forbidden("You do not have permission to view enrolled students for this course");
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const query = { course: courseId, status: { $ne: "cancelled" } };

  const [total, enrollments] = await Promise.all([
    Enrollment.countDocuments(query),
    Enrollment.find(query)
      .populate("student", "name email avatar status")
      .sort({ enrolledAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    course: { id: course._id, title: course.title, slug: course.slug },
    students: enrollments.map((e) => ({
      enrollmentId: e._id,
      student: e.student,
      status: e.status,
      enrolledAt: e.enrolledAt,
      completedAt: e.completedAt,
      progressPercent: e.progressPercent,
    })),
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

/**
 * Admin: Update enrollment status
 */
async function updateEnrollmentStatus(enrollmentId, adminUser, status) {
  validateEnrollmentId(enrollmentId);

  const enrollment = await Enrollment.findById(enrollmentId);
  if (!enrollment) {
    throw ApiError.notFound("Enrollment not found");
  }

  enrollment.status = status;
  if (status === "completed" && !enrollment.completedAt) {
    enrollment.completedAt = new Date();
  }
  await enrollment.save();

  return enrollment;
}

/**
 * Instructor / Admin: Get all students enrolled in courses owned by this instructor
 */
async function getInstructorEnrolledStudents(instructorId, { search = "", courseId = "", status = "", page = 1, limit = 50 } = {}) {
  const userIds = [instructorId];
  try {
    const instructorDoc = await User.findById(instructorId).select("email");
    if (instructorDoc && instructorDoc.email) {
      const matchUsers = await User.find({ email: instructorDoc.email.toLowerCase() }).select("_id");
      matchUsers.forEach((u) => {
        if (!userIds.some((id) => id.toString() === u._id.toString())) {
          userIds.push(u._id);
        }
      });
    }
  } catch {
    // ignore
  }

  const courseQuery = { instructor: { $in: userIds } };
  if (courseId && mongoose.Types.ObjectId.isValid(courseId)) {
    courseQuery._id = courseId;
  }
  const courses = await Course.find(courseQuery, "_id title slug thumbnail startDate expiresAt").lean();
  const courseIds = courses.map((c) => c._id);

  if (courseIds.length === 0) {
    return {
      students: [],
      courses: [],
      pagination: formatPaginationMeta(0, page, limit),
    };
  }

  const courseMap = new Map();
  for (const c of courses) {
    courseMap.set(c._id.toString(), c);
  }

  const enrollmentQuery = { course: { $in: courseIds } };
  if (status && status !== "all") {
    enrollmentQuery.status = status.toLowerCase();
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [total, enrollments] = await Promise.all([
    Enrollment.countDocuments(enrollmentQuery),
    Enrollment.find(enrollmentQuery)
      .populate("student", "name email phone targetPreparation avatar status")
      .populate("course", "title slug startDate expiresAt")
      .sort({ enrolledAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  const studentIds = enrollments.map((e) => e.student?._id).filter(Boolean);
  const progressDocs = await Progress.find({
    student: { $in: studentIds },
    course: { $in: courseIds },
  }).lean();

  const progressMap = new Map();
  for (const p of progressDocs) {
    const key = `${p.student.toString()}_${p.course.toString()}`;
    progressMap.set(key, p);
  }

  let mappedStudents = enrollments.map((e) => {
    const stu = e.student || {};
    const crs = e.course || courseMap.get(e.course?.toString()) || {};
    const key = `${stu._id?.toString()}_${crs._id?.toString()}`;
    const prog = progressMap.get(key);
    const progressPercent = prog?.percent ?? e.progressPercent ?? 0;

    let displayStatus = "Active";
    if (e.status === "completed" || progressPercent >= 100) {
      displayStatus = "Completed";
    } else if (e.status === "cancelled") {
      displayStatus = "Cancelled";
    }

    const resolvedExpiry = e.expiresAt || crs.expiresAt || (e.enrolledAt
      ? new Date(new Date(e.enrolledAt).setFullYear(new Date(e.enrolledAt).getFullYear() + 1))
      : null);

    return {
      id: e._id.toString(),
      name: stu.name || "Student",
      email: stu.email || "",
      phone: stu.phone || "",
      targetPreparation: stu.targetPreparation || "",
      avatar: stu.avatar || "/students/student-1.svg",
      courseId: crs._id ? crs._id.toString() : "",
      courseTitle: crs.title || "Course",
      enrollmentDate: e.enrolledAt ? new Date(e.enrolledAt).toISOString().split("T")[0] : "",
      courseStartDate: crs.startDate ? new Date(crs.startDate).toISOString().split("T")[0] : "",
      expiresAt: resolvedExpiry ? new Date(resolvedExpiry).toISOString().split("T")[0] : "",
      progress: progressPercent,
      status: displayStatus,
    };
  });

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    mappedStudents = mappedStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phone && s.phone.toLowerCase().includes(q)) ||
        (s.targetPreparation && s.targetPreparation.toLowerCase().includes(q)) ||
        s.courseTitle.toLowerCase().includes(q)
    );
  }

  return {
    students: mappedStudents,
    courses: courses.map((c) => ({ id: c._id.toString(), title: c.title, slug: c.slug })),
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

module.exports = {
  getMyEnrollments,
  enrollInFreeCourse,
  getEnrollmentStatus,
  getCourseEnrolledStudents,
  getInstructorEnrolledStudents,
  updateEnrollmentStatus,
};
