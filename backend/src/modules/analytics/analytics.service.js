const mongoose = require("mongoose");
const User = require("../../models/User.model");
const Course = require("../../models/Course.model");
const Enrollment = require("../../models/Enrollment.model");
const Lesson = require("../../models/Lesson.model");
const Progress = require("../../models/Progress.model");
const ClassroomAssignment = require("../../models/ClassroomAssignment.model");
const AssignmentSubmission = require("../../models/AssignmentSubmission.model");
const ClassroomQuiz = require("../../models/ClassroomQuiz.model");
const QuizAttempt = require("../../models/QuizAttempt.model");
const ApiError = require("../../utils/apiError");
const { USER_ROLES, COURSE_STATUS } = require("../../config/constants.config");

function resolveRangeCutoff(range = "30d") {
  const normalized = String(range || "30d").toLowerCase();
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  if (normalized === "7d") return new Date(now - 7 * day);
  if (normalized === "30d") return new Date(now - 30 * day);
  if (normalized === "90d") return new Date(now - 90 * day);
  if (normalized === "6m") return new Date(now - 180 * day);
  if (normalized === "12m") return new Date(now - 365 * day);
  return null; // "all"
}

function toDayKey(dateVal) {
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function round1(num) {
  return Number((Number(num) || 0).toFixed(1));
}

function buildTrendBuckets(cutoff, lessonEvents, submissionEvents, attemptEvents) {
  const buckets = new Map();
  const addEvent = (dateVal, field) => {
    if (!dateVal) return;
    if (cutoff && new Date(dateVal) < cutoff) return;
    const key = toDayKey(dateVal);
    if (!key) return;
    if (!buckets.has(key)) {
      buckets.set(key, {
        date: key,
        lessonCompletions: 0,
        assignmentSubmissions: 0,
        quizAttempts: 0,
      });
    }
    buckets.get(key)[field] += 1;
  };

  for (const d of lessonEvents) addEvent(d, "lessonCompletions");
  for (const d of submissionEvents) addEvent(d, "assignmentSubmissions");
  for (const d of attemptEvents) addEvent(d, "quizAttempts");

  return Array.from(buckets.values()).sort((a, b) => a.date.localeCompare(b.date));
}

async function aggregateCourseMetrics(courseIds, cutoff) {
  if (!courseIds.length) {
    return {
      enrollmentMap: new Map(),
      activeStudentSets: new Map(),
      lessonCountMap: new Map(),
      progressStatsMap: new Map(),
      assignmentStatsMap: new Map(),
      quizStatsMap: new Map(),
      lessonDates: [],
      submissionDates: [],
      attemptDates: [],
    };
  }

  const [
    enrollmentAgg,
    lessonAgg,
    progressDocs,
    publishedAssignments,
    submissions,
    publishedQuizzes,
    attempts,
  ] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds }, status: { $in: ["active", "completed"] } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
    Lesson.aggregate([
      { $match: { course: { $in: courseIds }, isPublished: { $ne: false } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
    Progress.find({ course: { $in: courseIds } })
      .select("course student percent isCompleted completedLessons lastAccessedAt")
      .lean(),
    ClassroomAssignment.find({ course: { $in: courseIds }, status: "published" })
      .select("_id course maxMarks")
      .lean(),
    AssignmentSubmission.find({ course: { $in: courseIds } })
      .select("course assignment student status marksAwarded submittedAt")
      .lean(),
    ClassroomQuiz.find({ course: { $in: courseIds }, status: "published" })
      .select("_id course")
      .lean(),
    QuizAttempt.find({
      course: { $in: courseIds },
      status: { $in: ["submitted", "auto_submitted"] },
    })
      .select("course quiz student percentage isPassed submittedAt")
      .lean(),
  ]);

  const enrollmentMap = new Map(
    enrollmentAgg.map((e) => [e._id.toString(), e.count])
  );
  const lessonCountMap = new Map(
    lessonAgg.map((l) => [l._id.toString(), l.count])
  );

  const activeStudentSets = new Map();
  const markActive = (cId, sId, dateVal) => {
    if (!dateVal || (cutoff && new Date(dateVal) < cutoff)) return;
    if (!activeStudentSets.has(cId)) activeStudentSets.set(cId, new Set());
    activeStudentSets.get(cId).add(sId.toString());
  };

  const progressStatsMap = new Map();
  const lessonDates = [];
  for (const p of progressDocs) {
    const cId = p.course.toString();
    if (!progressStatsMap.has(cId)) {
      progressStatsMap.set(cId, {
        percentSum: 0,
        recordsCount: 0,
        completedCount: 0,
        completedLessonsTotal: 0,
      });
    }
    const bucket = progressStatsMap.get(cId);
    bucket.percentSum += Number(p.percent) || 0;
    bucket.recordsCount += 1;
    if (p.isCompleted) bucket.completedCount += 1;
    const completedArr = Array.isArray(p.completedLessons) ? p.completedLessons : [];
    bucket.completedLessonsTotal += completedArr.length;
    markActive(cId, p.student, p.lastAccessedAt);
    for (const item of completedArr) {
      if (item.completedAt) {
        lessonDates.push(item.completedAt);
        markActive(cId, p.student, item.completedAt);
      }
    }
  }

  const assignmentMaxMap = new Map(
    publishedAssignments.map((a) => [a._id.toString(), Number(a.maxMarks) || 100])
  );
  const assignmentCountByCourse = new Map();
  for (const a of publishedAssignments) {
    const cId = a.course.toString();
    assignmentCountByCourse.set(cId, (assignmentCountByCourse.get(cId) || 0) + 1);
  }

  const assignmentStatsMap = new Map();
  const submissionDates = [];
  for (const s of submissions) {
    const cId = s.course.toString();
    if (!assignmentStatsMap.has(cId)) {
      assignmentStatsMap.set(cId, {
        totalSubmissions: 0,
        pendingEvaluations: 0,
        evaluatedCount: 0,
        percentSum: 0,
      });
    }
    const bucket = assignmentStatsMap.get(cId);
    if (!cutoff || (s.submittedAt && new Date(s.submittedAt) >= cutoff)) {
      bucket.totalSubmissions += 1;
    }
    if (s.status === "submitted" || s.status === "late") {
      bucket.pendingEvaluations += 1;
    }
    if (s.status === "evaluated" && s.marksAwarded !== null) {
      const maxM = assignmentMaxMap.get(s.assignment.toString()) || 100;
      bucket.evaluatedCount += 1;
      bucket.percentSum += (Number(s.marksAwarded) / maxM) * 100;
    }
    if (s.submittedAt) {
      submissionDates.push(s.submittedAt);
      markActive(cId, s.student, s.submittedAt);
    }
  }

  const quizStatsMap = new Map();
  const attemptDates = [];
  for (const att of attempts) {
    const cId = att.course.toString();
    if (!quizStatsMap.has(cId)) {
      quizStatsMap.set(cId, {
        totalAttempts: 0,
        passCount: 0,
        percentageSum: 0,
      });
    }
    const bucket = quizStatsMap.get(cId);
    if (!cutoff || (att.submittedAt && new Date(att.submittedAt) >= cutoff)) {
      bucket.totalAttempts += 1;
      bucket.percentageSum += Number(att.percentage) || 0;
      if (att.isPassed) bucket.passCount += 1;
    }
    if (att.submittedAt) {
      attemptDates.push(att.submittedAt);
      markActive(cId, att.student, att.submittedAt);
    }
  }

  // Attach assignment counts so callers can compute submission rate
  for (const [cId, count] of assignmentCountByCourse.entries()) {
    if (!assignmentStatsMap.has(cId)) {
      assignmentStatsMap.set(cId, {
        totalSubmissions: 0,
        pendingEvaluations: 0,
        evaluatedCount: 0,
        percentSum: 0,
      });
    }
    assignmentStatsMap.get(cId).publishedCount = count;
  }
  for (const q of publishedQuizzes) {
    const cId = q.course.toString();
    if (!quizStatsMap.has(cId)) {
      quizStatsMap.set(cId, {
        totalAttempts: 0,
        passCount: 0,
        percentageSum: 0,
      });
    }
    quizStatsMap.get(cId).publishedCount =
      (quizStatsMap.get(cId).publishedCount || 0) + 1;
  }

  return {
    enrollmentMap,
    activeStudentSets,
    lessonCountMap,
    progressStatsMap,
    assignmentStatsMap,
    quizStatsMap,
    lessonDates,
    submissionDates,
    attemptDates,
  };
}

async function getInstructorCourseAnalytics(user, { range = "30d", courseId = "" } = {}) {
  const cutoff = resolveRangeCutoff(range);
  const courseQuery =
    user.role === USER_ROLES.ADMIN ? {} : { instructor: user._id };

  if (courseId) {
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      throw ApiError.badRequest("Invalid course ID.");
    }
    courseQuery._id = new mongoose.Types.ObjectId(courseId);
  }

  const courses = await Course.find(courseQuery)
    .select("title slug status price")
    .sort({ createdAt: -1 })
    .lean();

  if (courseId && courses.length === 0) {
    throw ApiError.forbidden(
      "Course not found or you do not have permission to view its analytics."
    );
  }

  const courseIds = courses.map((c) => c._id);
  const metrics = await aggregateCourseMetrics(courseIds, cutoff);

  const globalActiveStudents = new Set();
  let totalEnrollments = 0;
  let completionPercentSum = 0;
  let completionCoursesCount = 0;
  let totalCompletedLessons = 0;
  let quizScoreWeightedSum = 0;
  let totalQuizAttempts = 0;
  let totalQuizPasses = 0;
  let totalSubmissions = 0;
  let totalPossibleSubmissions = 0;
  let totalPendingEvaluations = 0;
  let assignScoreWeightedSum = 0;
  let totalEvaluatedAssignments = 0;

  const courseComparisons = courses.map((c) => {
    const cId = c._id.toString();
    const enrolled = metrics.enrollmentMap.get(cId) || 0;
    const activeSet = metrics.activeStudentSets.get(cId) || new Set();
    for (const sid of activeSet) globalActiveStudents.add(sid);

    const pStats = metrics.progressStatsMap.get(cId);
    const completionRate =
      enrolled > 0 && pStats ? round1(pStats.percentSum / enrolled) : 0;
    const completedLessons = pStats ? pStats.completedLessonsTotal : 0;
    const totalLessons = metrics.lessonCountMap.get(cId) || 0;

    const qStats = metrics.quizStatsMap.get(cId);
    const avgQuizScore =
      qStats && qStats.totalAttempts > 0
        ? round1(qStats.percentageSum / qStats.totalAttempts)
        : 0;
    const quizPassRate =
      qStats && qStats.totalAttempts > 0
        ? round1((qStats.passCount / qStats.totalAttempts) * 100)
        : 0;

    const aStats = metrics.assignmentStatsMap.get(cId);
    const pubAssignCount = aStats?.publishedCount || 0;
    const possibleSubs = enrolled * pubAssignCount;
    const submissionRate =
      possibleSubs > 0 && aStats
        ? Math.min(100, round1((aStats.totalSubmissions / possibleSubs) * 100))
        : 0;
    const avgAssignScore =
      aStats && aStats.evaluatedCount > 0
        ? round1(aStats.percentSum / aStats.evaluatedCount)
        : 0;
    const pendingEvaluations = aStats ? aStats.pendingEvaluations : 0;

    totalEnrollments += enrolled;
    if (enrolled > 0) {
      completionPercentSum += completionRate;
      completionCoursesCount += 1;
    }
    totalCompletedLessons += completedLessons;
    if (qStats) {
      totalQuizAttempts += qStats.totalAttempts;
      totalQuizPasses += qStats.passCount;
      quizScoreWeightedSum += qStats.percentageSum;
    }
    if (aStats) {
      totalSubmissions += aStats.totalSubmissions;
      totalPossibleSubmissions += possibleSubs;
      totalPendingEvaluations += pendingEvaluations;
      totalEvaluatedAssignments += aStats.evaluatedCount;
      assignScoreWeightedSum += aStats.percentSum;
    }

    return {
      courseId: cId,
      title: c.title,
      slug: c.slug,
      status: c.status,
      enrolledStudents: enrolled,
      activeStudents: activeSet.size,
      completionRate,
      completedLessons,
      totalLessons,
      avgQuizScore,
      quizPassRate,
      assignmentSubmissionRate: submissionRate,
      pendingEvaluations,
      avgAssignmentMarks: avgAssignScore,
    };
  });

  // Recent activity across instructor's courses
  const [recentSubs, recentAttempts] = courseIds.length
    ? await Promise.all([
        AssignmentSubmission.find({ course: { $in: courseIds } })
          .populate("student", "name")
          .populate("assignment", "title")
          .populate("course", "title")
          .sort({ submittedAt: -1 })
          .limit(8)
          .lean(),
        QuizAttempt.find({
          course: { $in: courseIds },
          status: { $in: ["submitted", "auto_submitted"] },
        })
          .populate("student", "name")
          .populate("quiz", "title")
          .populate("course", "title")
          .sort({ submittedAt: -1 })
          .limit(8)
          .lean(),
      ])
    : [[], []];

  const recentActivity = [
    ...recentSubs.map((s) => ({
      id: `sub-${s._id}`,
      type: "assignment_submission",
      studentName: s.student?.name || "Student",
      courseTitle: s.course?.title || "Course",
      label: `Submitted "${s.assignment?.title || "Assignment"}"`,
      timestamp: s.submittedAt,
    })),
    ...recentAttempts.map((a) => ({
      id: `quiz-${a._id}`,
      type: "quiz_attempt",
      studentName: a.student?.name || "Student",
      courseTitle: a.course?.title || "Course",
      label: `Completed "${a.quiz?.title || "Quiz"}" (${a.percentage}%)`,
      timestamp: a.submittedAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 10);

  return {
    range,
    stats: {
      totalCourses: courses.length,
      totalEnrolledStudents: totalEnrollments,
      activeStudents: globalActiveStudents.size,
      averageCompletionPercent:
        completionCoursesCount > 0
          ? round1(completionPercentSum / completionCoursesCount)
          : 0,
      completedLessonsTotal: totalCompletedLessons,
      averageQuizScorePercent:
        totalQuizAttempts > 0 ? round1(quizScoreWeightedSum / totalQuizAttempts) : 0,
      quizPassRate:
        totalQuizAttempts > 0 ? round1((totalQuizPasses / totalQuizAttempts) * 100) : 0,
      assignmentSubmissionRate:
        totalPossibleSubmissions > 0
          ? Math.min(100, round1((totalSubmissions / totalPossibleSubmissions) * 100))
          : 0,
      pendingEvaluations: totalPendingEvaluations,
      averageAssignmentScorePercent:
        totalEvaluatedAssignments > 0
          ? round1(assignScoreWeightedSum / totalEvaluatedAssignments)
          : 0,
    },
    courseComparisons,
    activityTrends: buildTrendBuckets(
      cutoff,
      metrics.lessonDates,
      metrics.submissionDates,
      metrics.attemptDates
    ),
    recentActivity,
  };
}

async function listInstructorCourseStudents(
  courseId,
  user,
  { page = 1, limit = 10, search = "" } = {}
) {
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest("Invalid course ID.");
  }

  const course = await Course.findById(courseId).select("title instructor").lean();
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }
  if (
    user.role !== USER_ROLES.ADMIN &&
    course.instructor.toString() !== user._id.toString()
  ) {
    throw ApiError.forbidden("You do not have permission to view students for this course.");
  }

  const enrollments = await Enrollment.find({
    course: course._id,
    status: { $in: ["active", "completed"] },
  })
    .populate("student", "name email avatar")
    .sort({ enrolledAt: -1 })
    .lean();

  const q = String(search || "").trim().toLowerCase();
  const filteredEnrollments = enrollments.filter((enr) => {
    if (!enr.student) return false;
    if (!q) return true;
    return (
      (enr.student.name || "").toLowerCase().includes(q) ||
      (enr.student.email || "").toLowerCase().includes(q)
    );
  });

  const total = filteredEnrollments.length;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const slice = filteredEnrollments.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  const studentIds = slice.map((e) => e.student._id);
  const [totalLessons, progressDocs, submissions, assignments, attempts] =
    await Promise.all([
      Lesson.countDocuments({ course: course._id, isPublished: { $ne: false } }),
      Progress.find({ course: course._id, student: { $in: studentIds } }).lean(),
      AssignmentSubmission.find({
        course: course._id,
        student: { $in: studentIds },
      }).lean(),
      ClassroomAssignment.find({ course: course._id, status: "published" })
        .select("_id maxMarks")
        .lean(),
      QuizAttempt.find({
        course: course._id,
        student: { $in: studentIds },
        status: { $in: ["submitted", "auto_submitted"] },
      }).lean(),
    ]);

  const progressMap = new Map(progressDocs.map((p) => [p.student.toString(), p]));
  const maxMarksMap = new Map(
    assignments.map((a) => [a._id.toString(), Number(a.maxMarks) || 100])
  );

  const students = slice.map((enr) => {
    const sid = enr.student._id.toString();
    const prog = progressMap.get(sid);
    const stuSubs = submissions.filter((s) => s.student.toString() === sid);
    const evalSubs = stuSubs.filter(
      (s) => s.status === "evaluated" && s.marksAwarded !== null
    );
    const assignAvg =
      evalSubs.length > 0
        ? round1(
            evalSubs.reduce(
              (sum, s) =>
                sum +
                (Number(s.marksAwarded) /
                  (maxMarksMap.get(s.assignment.toString()) || 100)) *
                  100,
              0
            ) / evalSubs.length
          )
        : null;

    const stuAtts = attempts.filter((a) => a.student.toString() === sid);
    const quizAvg =
      stuAtts.length > 0
        ? round1(
            stuAtts.reduce((sum, a) => sum + (Number(a.percentage) || 0), 0) /
              stuAtts.length
          )
        : null;

    return {
      studentId: sid,
      name: enr.student.name,
      email: enr.student.email,
      avatar: enr.student.avatar || "",
      enrolledAt: enr.enrolledAt,
      progressPercent: prog ? Number(prog.percent) || 0 : 0,
      completedLessonsCount: prog?.completedLessons?.length || 0,
      totalLessonsCount: totalLessons,
      assignmentsSubmittedCount: stuSubs.length,
      assignmentAvgPercent: assignAvg,
      quizAttemptsCount: stuAtts.length,
      quizAvgPercent: quizAvg,
      lastActivityAt: prog?.lastAccessedAt || enr.enrolledAt,
    };
  });

  return {
    course: { id: course._id.toString(), title: course.title },
    pagination: { total, page: pageNum, limit: limitNum, totalPages },
    students,
  };
}

async function getInstructorStudentPerformance(courseId, studentId, user) {
  if (
    !mongoose.Types.ObjectId.isValid(courseId) ||
    !mongoose.Types.ObjectId.isValid(studentId)
  ) {
    throw ApiError.badRequest("Invalid course or student ID.");
  }

  const course = await Course.findById(courseId).select("title instructor").lean();
  if (!course) {
    throw ApiError.notFound("Course not found.");
  }
  if (
    user.role !== USER_ROLES.ADMIN &&
    course.instructor.toString() !== user._id.toString()
  ) {
    throw ApiError.forbidden("You do not have permission to view this course.");
  }

  const enrollment = await Enrollment.findOne({
    course: course._id,
    student: studentId,
    status: { $in: ["active", "completed"] },
  })
    .populate("student", "name avatar")
    .lean();

  if (!enrollment || !enrollment.student) {
    throw ApiError.notFound("Student is not enrolled in this course.");
  }

  const [lessons, progress, assignments, submissions, quizzes, attempts] =
    await Promise.all([
      Lesson.find({ course: course._id, isPublished: { $ne: false } })
        .select("title topic order duration")
        .sort({ order: 1 })
        .lean(),
      Progress.findOne({ course: course._id, student: studentId }).lean(),
      ClassroomAssignment.find({ course: course._id, status: "published" })
        .select("title maxMarks dueDate")
        .sort({ dueDate: 1 })
        .lean(),
      AssignmentSubmission.find({ course: course._id, student: studentId }).lean(),
      ClassroomQuiz.find({ course: course._id, status: "published" })
        .select("title totalMarks passingMarks")
        .sort({ startDate: 1 })
        .lean(),
      QuizAttempt.find({
        course: course._id,
        student: studentId,
        status: { $in: ["submitted", "auto_submitted"] },
      })
        .sort({ attemptNumber: 1 })
        .lean(),
    ]);

  const completedMap = new Map(
    (progress?.completedLessons || []).map((c) => [
      c.lesson.toString(),
      c.completedAt,
    ])
  );

  const completedLessonsList = [];
  const remainingLessonsList = [];
  for (const l of lessons) {
    const lid = l._id.toString();
    if (completedMap.has(lid)) {
      completedLessonsList.push({
        id: lid,
        title: l.title,
        topic: l.topic || "Lessons",
        completedAt: completedMap.get(lid),
      });
    } else {
      remainingLessonsList.push({
        id: lid,
        title: l.title,
        topic: l.topic || "Lessons",
      });
    }
  }

  const subMap = new Map(submissions.map((s) => [s.assignment.toString(), s]));
  let evalPercentSum = 0;
  let evalCount = 0;
  const assignmentItems = assignments.map((a) => {
    const sub = subMap.get(a._id.toString());
    if (sub && sub.status === "evaluated" && sub.marksAwarded !== null) {
      evalCount += 1;
      evalPercentSum += (Number(sub.marksAwarded) / (Number(a.maxMarks) || 100)) * 100;
    }
    return {
      assignmentId: a._id.toString(),
      title: a.title,
      maxMarks: a.maxMarks,
      status: sub ? sub.status : "not_submitted",
      marksAwarded: sub?.marksAwarded ?? null,
      feedback: sub?.feedback || "",
      submittedAt: sub?.submittedAt || null,
      isLate: Boolean(sub?.isLate),
    };
  });

  const attemptsByQuiz = new Map();
  for (const att of attempts) {
    const qid = att.quiz.toString();
    if (!attemptsByQuiz.has(qid)) attemptsByQuiz.set(qid, []);
    attemptsByQuiz.get(qid).push(att);
  }

  let quizPercentSum = 0;
  let quizAttemptedCount = 0;
  let quizPassedCount = 0;
  const quizItems = quizzes.map((q) => {
    const qAtts = attemptsByQuiz.get(q._id.toString()) || [];
    const best = qAtts.reduce(
      (top, cur) => (!top || cur.percentage > top.percentage ? cur : top),
      null
    );
    if (best) {
      quizAttemptedCount += 1;
      quizPercentSum += Number(best.percentage) || 0;
      if (qAtts.some((a) => a.isPassed)) quizPassedCount += 1;
    }
    return {
      quizId: q._id.toString(),
      title: q.title,
      totalMarks: q.totalMarks,
      passingMarks: q.passingMarks,
      attemptsCount: qAtts.length,
      bestScore: best ? best.marksObtained : null,
      bestPercentage: best ? best.percentage : null,
      isPassed: qAtts.some((a) => a.isPassed),
    };
  });

  const recentActivity = [
    ...completedLessonsList.map((c) => ({
      id: `les-${c.id}`,
      type: "lesson_completed",
      label: `Completed lesson "${c.title}"`,
      timestamp: c.completedAt,
    })),
    ...submissions.map((s) => ({
      id: `sub-${s._id}`,
      type: "assignment_submission",
      label: `Submitted assignment (${s.status})`,
      timestamp: s.submittedAt,
    })),
    ...attempts.map((a) => ({
      id: `quiz-${a._id}`,
      type: "quiz_attempt",
      label: `Completed quiz attempt #${a.attemptNumber} (${a.percentage}%)`,
      timestamp: a.submittedAt,
    })),
  ]
    .filter((item) => item.timestamp)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 12);

  return {
    student: {
      id: enrollment.student._id.toString(),
      name: enrollment.student.name,
      avatar: enrollment.student.avatar || "",
      enrolledAt: enrollment.enrolledAt,
    },
    course: {
      id: course._id.toString(),
      title: course.title,
      totalLessons: lessons.length,
    },
    progress: {
      percent: progress ? Number(progress.percent) || 0 : 0,
      isCompleted: Boolean(progress?.isCompleted),
      completedLessonsCount: completedLessonsList.length,
      remainingLessonsCount: remainingLessonsList.length,
      completedLessonsList,
      remainingLessonsList,
      lastAccessedAt: progress?.lastAccessedAt || enrollment.enrolledAt,
    },
    assignments: {
      totalAssignments: assignments.length,
      submittedCount: submissions.length,
      evaluatedCount: evalCount,
      avgMarksPercent: evalCount > 0 ? round1(evalPercentSum / evalCount) : 0,
      items: assignmentItems,
    },
    quizzes: {
      totalQuizzes: quizzes.length,
      attemptedCount: quizAttemptedCount,
      passedCount: quizPassedCount,
      avgScorePercent:
        quizAttemptedCount > 0 ? round1(quizPercentSum / quizAttemptedCount) : 0,
      items: quizItems,
    },
    recentActivity,
  };
}

async function getStudentLearningAnalytics(user, { range = "30d" } = {}) {
  const cutoff = resolveRangeCutoff(range);
  const enrollments = await Enrollment.find({
    student: user._id,
    status: { $in: ["active", "completed"] },
  })
    .populate("course", "title slug")
    .sort({ enrolledAt: -1 })
    .lean();

  const validEnrollments = enrollments.filter((e) => e.course);
  const courseIds = validEnrollments.map((e) => e.course._id);

  if (courseIds.length === 0) {
    return {
      range,
      stats: {
        enrolledCoursesCount: 0,
        completedCoursesCount: 0,
        overallProgressPercent: 0,
        totalCompletedLessons: 0,
        assignmentsSubmitted: 0,
        totalPublishedAssignments: 0,
        averageAssignmentPercent: 0,
        quizzesAttempted: 0,
        quizzesPassed: 0,
        averageQuizPercent: 0,
      },
      courseProgress: [],
      activityTrends: [],
      recentActivity: [],
    };
  }

  const [
    lessonAgg,
    progressDocs,
    publishedAssignments,
    submissions,
    attempts,
  ] = await Promise.all([
    Lesson.aggregate([
      { $match: { course: { $in: courseIds }, isPublished: { $ne: false } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
    Progress.find({ student: user._id, course: { $in: courseIds } }).lean(),
    ClassroomAssignment.find({ course: { $in: courseIds }, status: "published" })
      .select("_id course maxMarks title")
      .lean(),
    AssignmentSubmission.find({ student: user._id, course: { $in: courseIds } })
      .populate("assignment", "title maxMarks")
      .lean(),
    QuizAttempt.find({
      student: user._id,
      course: { $in: courseIds },
      status: { $in: ["submitted", "auto_submitted"] },
    })
      .populate("quiz", "title")
      .lean(),
  ]);

  const lessonCountMap = new Map(lessonAgg.map((l) => [l._id.toString(), l.count]));
  const progressMap = new Map(progressDocs.map((p) => [p.course.toString(), p]));
  const assignMaxMap = new Map(
    publishedAssignments.map((a) => [a._id.toString(), Number(a.maxMarks) || 100])
  );

  const lessonDates = [];
  let totalCompletedLessons = 0;
  let completedCoursesCount = 0;
  let progressSum = 0;

  for (const p of progressDocs) {
    if (p.isCompleted) completedCoursesCount += 1;
    progressSum += Number(p.percent) || 0;
    for (const item of p.completedLessons || []) {
      totalCompletedLessons += 1;
      if (item.completedAt) lessonDates.push(item.completedAt);
    }
  }

  const evalSubs = submissions.filter(
    (s) => s.status === "evaluated" && s.marksAwarded !== null
  );
  const avgAssignmentPercent =
    evalSubs.length > 0
      ? round1(
          evalSubs.reduce(
            (sum, s) =>
              sum +
              (Number(s.marksAwarded) /
                (assignMaxMap.get(s.assignment?._id?.toString() || s.assignment?.toString()) ||
                  100)) *
                100,
            0
          ) / evalSubs.length
        )
      : 0;

  const avgQuizPercent =
    attempts.length > 0
      ? round1(
          attempts.reduce((sum, a) => sum + (Number(a.percentage) || 0), 0) /
            attempts.length
        )
      : 0;
  const quizzesPassed = attempts.filter((a) => a.isPassed).length;

  const courseProgress = validEnrollments.map((enr) => {
    const cId = enr.course._id.toString();
    const prog = progressMap.get(cId);
    const cSubs = evalSubs.filter((s) => s.course.toString() === cId);
    const cAssignAvg =
      cSubs.length > 0
        ? round1(
            cSubs.reduce(
              (sum, s) =>
                sum +
                (Number(s.marksAwarded) /
                  (assignMaxMap.get(
                    s.assignment?._id?.toString() || s.assignment?.toString()
                  ) || 100)) *
                  100,
              0
            ) / cSubs.length
          )
        : 0;
    const cAtts = attempts.filter((a) => a.course.toString() === cId);
    const cQuizAvg =
      cAtts.length > 0
        ? round1(
            cAtts.reduce((sum, a) => sum + (Number(a.percentage) || 0), 0) /
              cAtts.length
          )
        : 0;

    return {
      courseId: cId,
      title: enr.course.title,
      slug: enr.course.slug,
      progressPercent: prog ? Number(prog.percent) || 0 : 0,
      isCompleted: Boolean(prog?.isCompleted),
      completedLessons: prog?.completedLessons?.length || 0,
      totalLessons: lessonCountMap.get(cId) || 0,
      avgAssignmentPercent: cAssignAvg,
      avgQuizPercent: cQuizAvg,
    };
  });

  const recentActivity = [
    ...submissions.map((s) => ({
      id: `sub-${s._id}`,
      type: "assignment_submission",
      label: `Submitted "${s.assignment?.title || "Assignment"}"`,
      timestamp: s.submittedAt,
    })),
    ...attempts.map((a) => ({
      id: `quiz-${a._id}`,
      type: "quiz_attempt",
      label: `Completed "${a.quiz?.title || "Quiz"}" (${a.percentage}%)`,
      timestamp: a.submittedAt,
    })),
  ]
    .filter((i) => i.timestamp)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 10);

  return {
    range,
    stats: {
      enrolledCoursesCount: validEnrollments.length,
      completedCoursesCount,
      overallProgressPercent:
        validEnrollments.length > 0
          ? round1(progressSum / validEnrollments.length)
          : 0,
      totalCompletedLessons,
      assignmentsSubmitted: submissions.length,
      totalPublishedAssignments: publishedAssignments.length,
      averageAssignmentPercent: avgAssignmentPercent,
      quizzesAttempted: attempts.length,
      quizzesPassed,
      averageQuizPercent: avgQuizPercent,
    },
    courseProgress,
    activityTrends: buildTrendBuckets(
      cutoff,
      lessonDates,
      submissions.map((s) => s.submittedAt),
      attempts.map((a) => a.submittedAt)
    ),
    recentActivity,
  };
}

async function getAdminPlatformAnalytics({ range = "30d", page = 1, limit = 10 } = {}) {
  const cutoff = resolveRangeCutoff(range);

  const [
    totalStudents,
    totalInstructors,
    courses,
    totalEnrollments,
  ] = await Promise.all([
    User.countDocuments({ role: USER_ROLES.STUDENT }),
    User.countDocuments({ role: USER_ROLES.INSTRUCTOR }),
    Course.find({})
      .populate("instructor", "name")
      .select("title slug status instructor")
      .sort({ createdAt: -1 })
      .lean(),
    Enrollment.countDocuments({ status: { $in: ["active", "completed"] } }),
  ]);

  const publishedCourses = courses.filter(
    (c) => c.status === COURSE_STATUS.PUBLISHED
  ).length;
  const courseIds = courses.map((c) => c._id);
  const metrics = await aggregateCourseMetrics(courseIds, cutoff);

  const activeStudents = new Set();
  let completionPercentSum = 0;
  let completionCourses = 0;
  let totalQuizAttempts = 0;
  let totalQuizPasses = 0;
  let quizScoreWeightedSum = 0;
  let totalSubmissions = 0;
  let totalPossibleSubmissions = 0;
  let totalPendingEvaluations = 0;

  const allCourseRows = courses.map((c) => {
    const cId = c._id.toString();
    const enrolled = metrics.enrollmentMap.get(cId) || 0;
    const activeSet = metrics.activeStudentSets.get(cId) || new Set();
    for (const sid of activeSet) activeStudents.add(sid);

    const pStats = metrics.progressStatsMap.get(cId);
    const completionRate =
      enrolled > 0 && pStats ? round1(pStats.percentSum / enrolled) : 0;
    if (enrolled > 0) {
      completionPercentSum += completionRate;
      completionCourses += 1;
    }

    const qStats = metrics.quizStatsMap.get(cId);
    const avgQuizScore =
      qStats && qStats.totalAttempts > 0
        ? round1(qStats.percentageSum / qStats.totalAttempts)
        : 0;
    const quizPassRate =
      qStats && qStats.totalAttempts > 0
        ? round1((qStats.passCount / qStats.totalAttempts) * 100)
        : 0;
    if (qStats) {
      totalQuizAttempts += qStats.totalAttempts;
      totalQuizPasses += qStats.passCount;
      quizScoreWeightedSum += qStats.percentageSum;
    }

    const aStats = metrics.assignmentStatsMap.get(cId);
    const possibleSubs = enrolled * (aStats?.publishedCount || 0);
    const assignmentSubmissionRate =
      possibleSubs > 0 && aStats
        ? Math.min(100, round1((aStats.totalSubmissions / possibleSubs) * 100))
        : 0;
    if (aStats) {
      totalSubmissions += aStats.totalSubmissions;
      totalPossibleSubmissions += possibleSubs;
      totalPendingEvaluations += aStats.pendingEvaluations;
    }

    return {
      courseId: cId,
      title: c.title,
      slug: c.slug,
      status: c.status,
      instructorName: c.instructor?.name || "Instructor",
      enrolledStudents: enrolled,
      activeStudents: activeSet.size,
      completionRate,
      avgQuizScore,
      quizPassRate,
      assignmentSubmissionRate,
      pendingEvaluations: aStats?.pendingEvaluations || 0,
    };
  });

  const topCourses = [...allCourseRows]
    .sort(
      (a, b) =>
        b.enrolledStudents - a.enrolledStudents ||
        b.completionRate - a.completionRate
    )
    .slice(0, 5);

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
  const total = allCourseRows.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const courseAnalytics = allCourseRows.slice(
    (pageNum - 1) * limitNum,
    pageNum * limitNum
  );

  return {
    range,
    stats: {
      totalStudents,
      totalInstructors,
      totalCourses: courses.length,
      publishedCourses,
      totalEnrollments,
      activeStudents: activeStudents.size,
      averageCompletionRate:
        completionCourses > 0
          ? round1(completionPercentSum / completionCourses)
          : 0,
      overallQuizAveragePercent:
        totalQuizAttempts > 0
          ? round1(quizScoreWeightedSum / totalQuizAttempts)
          : 0,
      quizPassRate:
        totalQuizAttempts > 0
          ? round1((totalQuizPasses / totalQuizAttempts) * 100)
          : 0,
      assignmentSubmissionRate:
        totalPossibleSubmissions > 0
          ? Math.min(100, round1((totalSubmissions / totalPossibleSubmissions) * 100))
          : 0,
      pendingEvaluations: totalPendingEvaluations,
    },
    topCourses,
    pagination: { total, page: pageNum, limit: limitNum, totalPages },
    courseAnalytics,
    activityTrends: buildTrendBuckets(
      cutoff,
      metrics.lessonDates,
      metrics.submissionDates,
      metrics.attemptDates
    ),
  };
}

module.exports = {
  getInstructorCourseAnalytics,
  listInstructorCourseStudents,
  getInstructorStudentPerformance,
  getStudentLearningAnalytics,
  getAdminPlatformAnalytics,
};
