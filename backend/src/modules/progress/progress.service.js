const mongoose = require("mongoose");
const Progress = require("../../models/Progress.model");
const Enrollment = require("../../models/Enrollment.model");
const Course = require("../../models/Course.model");
const Lesson = require("../../models/Lesson.model");
const ApiError = require("../../utils/apiError");

/**
 * Get student course progress
 */
async function getCourseProgress(studentId, courseId) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }

  // Enforce student enrollment check
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: { $in: ["active", "completed"] },
  });

  if (!enrollment) {
    throw ApiError.forbidden("You must be enrolled in this course to view progress");
  }

  const [totalLessons, progress] = await Promise.all([
    Lesson.countDocuments({ course: courseId }),
    Progress.findOne({ student: studentId, course: courseId }),
  ]);

  const completedLessonIds = progress
    ? progress.completedLessons.map((item) => item.lesson.toString())
    : [];

  const completedCount = completedLessonIds.length;
  const percent = totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0;

  // Auto-sync percentage if needed
  if (progress && progress.percent !== percent) {
    progress.percent = percent;
    if (percent === 100 && !progress.isCompleted) {
      progress.isCompleted = true;
      progress.completedAt = new Date();
      enrollment.status = "completed";
      enrollment.completedAt = progress.completedAt;
      await enrollment.save();
    }
    await progress.save();
  }

  return {
    courseId,
    percent,
    totalLessons,
    completedCount,
    completedLessonIds,
    isCompleted: percent === 100 || (progress?.isCompleted ?? false),
    currentLesson: progress?.currentLesson || null,
    lastAccessedAt: progress?.lastAccessedAt || enrollment.enrolledAt,
  };
}

/**
 * Update single lesson progress (mark completed or incomplete)
 */
async function updateLessonProgress(studentId, lessonId, { completed = true } = {}) {
  if (!mongoose.Types.ObjectId.isValid(lessonId)) {
    throw ApiError.badRequest(`Invalid lesson ID format: '${lessonId}'`);
  }

  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    throw ApiError.notFound("Lesson not found");
  }

  const courseId = lesson.course;

  // Enforce student enrollment check
  const enrollment = await Enrollment.findOne({
    student: studentId,
    course: courseId,
    status: { $in: ["active", "completed"] },
  });

  if (!enrollment) {
    throw ApiError.forbidden("You must be enrolled in this course to track lesson progress");
  }

  let progress = await Progress.findOne({ student: studentId, course: courseId });
  if (!progress) {
    progress = new Progress({
      student: studentId,
      course: courseId,
      completedLessons: [],
      percent: 0,
    });
  }

  const totalLessons = await Lesson.countDocuments({ course: courseId });
  const lessonIdStr = lessonId.toString();

  const isAlreadyCompleted = progress.completedLessons.some(
    (item) => item.lesson.toString() === lessonIdStr
  );

  if (completed && !isAlreadyCompleted) {
    progress.completedLessons.push({
      lesson: lesson._id,
      completedAt: new Date(),
    });
  } else if (!completed && isAlreadyCompleted) {
    progress.completedLessons = progress.completedLessons.filter(
      (item) => item.lesson.toString() !== lessonIdStr
    );
  }

  const completedCount = progress.completedLessons.length;
  const percent = totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0;

  progress.percent = percent;
  progress.currentLesson = lesson._id;
  progress.lastAccessedAt = new Date();

  if (percent === 100) {
    progress.isCompleted = true;
    if (!progress.completedAt) progress.completedAt = new Date();

    enrollment.status = "completed";
    enrollment.completedAt = progress.completedAt;
    enrollment.progressPercent = 100;
    enrollment.lastAccessedAt = progress.lastAccessedAt;
    await enrollment.save();
  } else {
    progress.isCompleted = false;
    enrollment.progressPercent = percent;
    enrollment.lastAccessedAt = progress.lastAccessedAt;
    await enrollment.save();
  }

  await progress.save();

  return {
    lessonId: lesson._id,
    courseId,
    isLessonCompleted: completed,
    percent: progress.percent,
    isCourseCompleted: progress.isCompleted,
    completedLessonIds: progress.completedLessons.map((l) => l.lesson.toString()),
    completedCount,
    totalLessons,
  };
}

module.exports = {
  getCourseProgress,
  updateLessonProgress,
};

