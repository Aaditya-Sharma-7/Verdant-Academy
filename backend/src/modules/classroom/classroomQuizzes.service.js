const mongoose = require("mongoose");
const ClassroomQuiz = require("../../models/ClassroomQuiz.model");
const QuizAttempt = require("../../models/QuizAttempt.model");
const Enrollment = require("../../models/Enrollment.model");
const classroomService = require("./classroom.service");
const notificationsService = require("../notifications/notifications.service");
const ApiError = require("../../utils/apiError");
const logger = require("../../utils/logger");

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getQuizAvailability(quiz) {
  const now = new Date();
  const start = new Date(quiz.startDate);
  const end = new Date(quiz.endDate);
  if (now < start) return "upcoming";
  if (now > end) return "ended";
  return "active";
}

function sanitizeQuestionsInput(questions = []) {
  return questions.map((q) => ({
    ...(q.id && mongoose.Types.ObjectId.isValid(q.id) ? { _id: q.id } : {}),
    questionText: String(q.questionText).trim(),
    type: String(q.type || "mcq").toLowerCase(),
    options: (q.options || []).map((opt) => ({
      ...(opt.id && mongoose.Types.ObjectId.isValid(opt.id) ? { _id: opt.id } : {}),
      text: String(opt.text).trim(),
      isCorrect: Boolean(opt.isCorrect),
    })),
    marks: Number(q.marks) || 1,
    negativeMarks: Number(q.negativeMarks) || 0,
    explanation: typeof q.explanation === "string" ? q.explanation.trim() : "",
  }));
}

function mapQuizForManager(quiz, extra = {}) {
  return {
    id: quiz._id.toString(),
    courseId: quiz.course.toString(),
    title: quiz.title,
    description: quiz.description || "",
    instructions: quiz.instructions || "",
    totalMarks: quiz.totalMarks || 0,
    questionCount: Array.isArray(quiz.questions) ? quiz.questions.length : 0,
    durationMinutes: quiz.durationMinutes,
    startDate: quiz.startDate,
    endDate: quiz.endDate,
    passingMarks: quiz.passingMarks || 0,
    maxAttempts: quiz.maxAttempts || 1,
    negativeMarkingEnabled: Boolean(quiz.negativeMarkingEnabled),
    negativeMarksPerWrong: quiz.negativeMarksPerWrong || 0,
    randomizeQuestions: Boolean(quiz.randomizeQuestions),
    randomizeOptions: Boolean(quiz.randomizeOptions),
    showResultsImmediately: quiz.showResultsImmediately !== false,
    showCorrectAnswers: quiz.showCorrectAnswers !== false,
    status: quiz.status || "draft",
    availabilityState: getQuizAvailability(quiz),
    deadlineReminderSentAt: quiz.deadlineReminderSentAt || null,
    questions: (quiz.questions || []).map((q) => ({
      id: q._id.toString(),
      questionText: q.questionText,
      type: q.type,
      marks: q.marks,
      negativeMarks: q.negativeMarks || 0,
      explanation: q.explanation || "",
      options: (q.options || []).map((opt) => ({
        id: opt._id.toString(),
        text: opt.text,
        isCorrect: Boolean(opt.isCorrect),
      })),
    })),
    createdAt: quiz.createdAt,
    updatedAt: quiz.updatedAt,
    ...extra,
  };
}

function mapQuizSummaryForStudent(quiz, attempts = []) {
  const activeAttempt = attempts.find((a) => a.status === "in_progress") || null;
  const completedAttempts = attempts.filter((a) => a.status !== "in_progress");
  const availability = getQuizAvailability(quiz);
  const canStartNewAttempt =
    availability === "active" &&
    !activeAttempt &&
    attempts.length < (quiz.maxAttempts || 1);

  return {
    id: quiz._id.toString(),
    courseId: quiz.course.toString(),
    title: quiz.title,
    description: quiz.description || "",
    instructions: quiz.instructions || "",
    totalMarks: quiz.totalMarks || 0,
    questionCount: Array.isArray(quiz.questions) ? quiz.questions.length : 0,
    durationMinutes: quiz.durationMinutes,
    startDate: quiz.startDate,
    endDate: quiz.endDate,
    passingMarks: quiz.passingMarks || 0,
    maxAttempts: quiz.maxAttempts || 1,
    negativeMarkingEnabled: Boolean(quiz.negativeMarkingEnabled),
    negativeMarksPerWrong: quiz.negativeMarksPerWrong || 0,
    showResultsImmediately: quiz.showResultsImmediately !== false,
    showCorrectAnswers: quiz.showCorrectAnswers !== false,
    status: quiz.status,
    availabilityState: availability,
    attemptsUsed: attempts.length,
    activeAttemptId: activeAttempt ? activeAttempt._id.toString() : null,
    canStartNewAttempt,
    myAttempts: completedAttempts.map((a) => ({
      id: a._id.toString(),
      attemptNumber: a.attemptNumber,
      status: a.status,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      timeTakenSeconds: a.timeTakenSeconds,
      resultsVisible: quiz.showResultsImmediately !== false,
      ...(quiz.showResultsImmediately !== false
        ? {
            correctCount: a.correctCount,
            incorrectCount: a.incorrectCount,
            unattemptedCount: a.unattemptedCount,
            totalMarks: a.totalMarks,
            marksObtained: a.marksObtained,
            percentage: a.percentage,
            isPassed: a.isPassed,
          }
        : {}),
    })),
    createdAt: quiz.createdAt,
  };
}

function evaluateAttemptAgainstQuiz(attempt, quiz, finalStatus, submittedAt) {
  const answerMap = new Map(
    (attempt.answers || []).map((a) => [
      a.questionId.toString(),
      (a.selectedOptionIds || []).map((id) => id.toString()),
    ])
  );

  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;
  let rawMarks = 0;
  let totalMarks = 0;

  for (const q of quiz.questions || []) {
    const qMarks = Number(q.marks) || 1;
    totalMarks += qMarks;

    const selected = Array.from(
      new Set(answerMap.get(q._id.toString()) || [])
    ).sort();

    if (selected.length === 0) {
      unattemptedCount += 1;
      continue;
    }

    const correctIds = (q.options || [])
      .filter((o) => o.isCorrect)
      .map((o) => o._id.toString())
      .sort();

    const isExactMatch =
      selected.length === correctIds.length &&
      selected.every((val, idx) => val === correctIds[idx]);

    if (isExactMatch) {
      correctCount += 1;
      rawMarks += qMarks;
    } else {
      incorrectCount += 1;
      if (quiz.negativeMarkingEnabled) {
        const penalty =
          Number(q.negativeMarks) > 0
            ? Number(q.negativeMarks)
            : Number(quiz.negativeMarksPerWrong) || 0;
        rawMarks -= penalty;
      }
    }
  }

  const marksObtained = Math.max(0, Number(rawMarks.toFixed(2)));
  const clampedTotal = Number(totalMarks.toFixed(2));
  const percentage =
    clampedTotal > 0
      ? Number(((marksObtained / clampedTotal) * 100).toFixed(2))
      : 0;

  attempt.status = finalStatus;
  attempt.submittedAt = submittedAt;
  attempt.timeTakenSeconds = Math.max(
    0,
    Math.round(
      (submittedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000
    )
  );
  attempt.correctCount = correctCount;
  attempt.incorrectCount = incorrectCount;
  attempt.unattemptedCount = unattemptedCount;
  attempt.totalMarks = clampedTotal;
  attempt.marksObtained = marksObtained;
  attempt.percentage = percentage;
  attempt.isPassed = marksObtained >= (Number(quiz.passingMarks) || 0);
}

async function autoSubmitIfExpired(attempt, quiz) {
  if (attempt.status !== "in_progress") return false;
  const now = new Date();
  if (now < new Date(attempt.expiresAt)) return false;

  evaluateAttemptAgainstQuiz(
    attempt,
    quiz,
    "auto_submitted",
    new Date(attempt.expiresAt)
  );
  await attempt.save();
  return true;
}

function buildOrderedAttemptQuestions(attempt, quiz, includeAnswers) {
  const qMap = new Map(
    (quiz.questions || []).map((q) => [q._id.toString(), q])
  );
  const orderedQIds =
    Array.isArray(attempt.questionOrder) && attempt.questionOrder.length > 0
      ? attempt.questionOrder.map((id) => id.toString())
      : (quiz.questions || []).map((q) => q._id.toString());

  const ansMap = new Map(
    (attempt.answers || []).map((a) => [a.questionId.toString(), a])
  );

  return orderedQIds
    .map((qid) => qMap.get(qid))
    .filter(Boolean)
    .map((q) => {
      const qid = q._id.toString();
      const optMap = new Map((q.options || []).map((o) => [o._id.toString(), o]));
      const savedOrder =
        attempt.optionOrderMap?.get?.(qid) ||
        attempt.optionOrderMap?.[qid] ||
        null;
      const orderedOptIds =
        Array.isArray(savedOrder) && savedOrder.length > 0
          ? savedOrder.map((id) => id.toString())
          : (q.options || []).map((o) => o._id.toString());

      const studentAns = ansMap.get(qid);

      return {
        id: qid,
        questionText: q.questionText,
        type: q.type,
        marks: q.marks,
        negativeMarks: q.negativeMarks || 0,
        ...(includeAnswers ? { explanation: q.explanation || "" } : {}),
        selectedOptionIds: (studentAns?.selectedOptionIds || []).map((id) =>
          id.toString()
        ),
        markedForReview: Boolean(studentAns?.markedForReview),
        options: orderedOptIds
          .map((oid) => optMap.get(oid))
          .filter(Boolean)
          .map((o) => ({
            id: o._id.toString(),
            text: o.text,
            ...(includeAnswers ? { isCorrect: Boolean(o.isCorrect) } : {}),
          })),
      };
    });
}

function formatAttemptDetail(attempt, quiz, isManagerView) {
  const isFinished = attempt.status !== "in_progress";
  const canViewScores = isManagerView || quiz.showResultsImmediately !== false;
  const canViewCorrect =
    isFinished && (isManagerView || (canViewScores && quiz.showCorrectAnswers !== false));

  const remainingSeconds =
    attempt.status === "in_progress"
      ? Math.max(
          0,
          Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000)
        )
      : 0;

  return {
    id: attempt._id.toString(),
    quizId: quiz._id.toString(),
    quizTitle: quiz.title,
    instructions: quiz.instructions || "",
    durationMinutes: quiz.durationMinutes,
    passingMarks: quiz.passingMarks || 0,
    negativeMarkingEnabled: Boolean(quiz.negativeMarkingEnabled),
    negativeMarksPerWrong: quiz.negativeMarksPerWrong || 0,
    attemptNumber: attempt.attemptNumber,
    status: attempt.status,
    startedAt: attempt.startedAt,
    expiresAt: attempt.expiresAt,
    submittedAt: attempt.submittedAt,
    remainingSeconds,
    timeTakenSeconds: attempt.timeTakenSeconds || 0,
    resultsVisible: canViewScores,
    questions: buildOrderedAttemptQuestions(attempt, quiz, canViewCorrect),
    ...(isFinished && canViewScores
      ? {
          correctCount: attempt.correctCount,
          incorrectCount: attempt.incorrectCount,
          unattemptedCount: attempt.unattemptedCount,
          totalMarks: attempt.totalMarks,
          marksObtained: attempt.marksObtained,
          percentage: attempt.percentage,
          isPassed: attempt.isPassed,
        }
      : {}),
  };
}

async function notifyEnrolledStudents({ course, title, message, type = "Course Update", href }) {
  const enrollments = await Enrollment.find({
    course: course._id,
    status: { $in: ["active", "completed"] },
  }).select("student");

  await Promise.allSettled(
    enrollments.map((enr) =>
      notificationsService.sendNotification({
        recipient: enr.student,
        title,
        message,
        type,
        href,
        sendEmail: false,
      })
    )
  );
}

async function listQuizzes(courseIdOrSlug, user) {
  const course = await classroomService.resolveCourse(courseIdOrSlug);
  const access = await classroomService.assertClassroomReadAccess(course, user);

  const query = { course: course._id };
  if (!access.isManager) {
    query.status = "published";
  }

  const quizzes = await ClassroomQuiz.find(query).sort({
    startDate: 1,
    createdAt: -1,
  });

  if (!access.isManager) {
    const quizIds = quizzes.map((q) => q._id);
    const attempts = await QuizAttempt.find({
      quiz: { $in: quizIds },
      student: user._id,
    }).sort({ attemptNumber: -1 });

    // Auto-submit any expired in-progress attempts before returning summary
    for (const att of attempts) {
      const q = quizzes.find((item) => item._id.toString() === att.quiz.toString());
      if (q) {
        await autoSubmitIfExpired(att, q);
      }
    }

    const attemptsByQuiz = new Map();
    for (const att of attempts) {
      const key = att.quiz.toString();
      if (!attemptsByQuiz.has(key)) attemptsByQuiz.set(key, []);
      attemptsByQuiz.get(key).push(att);
    }

    return {
      accessRole: access.accessRole,
      isManager: false,
      quizzes: quizzes.map((q) =>
        mapQuizSummaryForStudent(q, attemptsByQuiz.get(q._id.toString()) || [])
      ),
    };
  }

  // Manager view: include attempt stats per quiz
  const allAttempts = await QuizAttempt.find({ course: course._id }).select(
    "quiz status marksObtained isPassed"
  );
  const statsMap = new Map();
  for (const att of allAttempts) {
    const key = att.quiz.toString();
    if (!statsMap.has(key)) {
      statsMap.set(key, {
        totalAttempts: 0,
        completedAttempts: 0,
        passedCount: 0,
        scoreSum: 0,
      });
    }
    const bucket = statsMap.get(key);
    bucket.totalAttempts += 1;
    if (att.status !== "in_progress") {
      bucket.completedAttempts += 1;
      bucket.scoreSum += Number(att.marksObtained) || 0;
      if (att.isPassed) bucket.passedCount += 1;
    }
  }

  return {
    accessRole: access.accessRole,
    isManager: true,
    quizzes: quizzes.map((q) => {
      const bucket = statsMap.get(q._id.toString()) || {
        totalAttempts: 0,
        completedAttempts: 0,
        passedCount: 0,
        scoreSum: 0,
      };
      return mapQuizForManager(q, {
        attemptStats: {
          totalAttempts: bucket.totalAttempts,
          completedAttempts: bucket.completedAttempts,
          passedCount: bucket.passedCount,
          averageMarks:
            bucket.completedAttempts > 0
              ? Number((bucket.scoreSum / bucket.completedAttempts).toFixed(2))
              : 0,
        },
      });
    }),
  };
}

async function createQuiz(courseIdOrSlug, data, user) {
  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const status = (data.status || "draft").toLowerCase();
  const quiz = await ClassroomQuiz.create({
    course: course._id,
    createdBy: user._id,
    title: data.title.trim(),
    description: (data.description || "").trim(),
    instructions: (data.instructions || "").trim(),
    questions: sanitizeQuestionsInput(data.questions || []),
    durationMinutes: Number(data.durationMinutes) || 30,
    startDate: new Date(data.startDate),
    endDate: new Date(data.endDate),
    passingMarks: Number(data.passingMarks) || 0,
    maxAttempts: Number(data.maxAttempts) || 1,
    negativeMarkingEnabled: Boolean(data.negativeMarkingEnabled),
    negativeMarksPerWrong: Number(data.negativeMarksPerWrong) || 0,
    randomizeQuestions: Boolean(data.randomizeQuestions),
    randomizeOptions: Boolean(data.randomizeOptions),
    showResultsImmediately: data.showResultsImmediately !== false,
    showCorrectAnswers: data.showCorrectAnswers !== false,
    status,
    publishedNotifiedAt: status === "published" ? new Date() : null,
  });

  if (status === "published") {
    try {
      await notifyEnrolledStudents({
        course,
        title: "New Course Quiz Published",
        message: `"${quiz.title}" (${quiz.durationMinutes} min) is now scheduled in ${course.title}.`,
        href: `/student/classroom/${course._id}`,
      });
    } catch (err) {
      logger.warn(`[QUIZ] Failed to notify students on publish: ${err.message}`);
    }
  }

  return mapQuizForManager(quiz);
}

async function updateQuiz(courseIdOrSlug, quizId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    throw ApiError.badRequest("Invalid quiz ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const quiz = await ClassroomQuiz.findOne({ _id: quizId, course: course._id });
  if (!quiz) {
    throw ApiError.notFound("Quiz not found.");
  }

  const nextStart =
    data.startDate !== undefined ? new Date(data.startDate) : quiz.startDate;
  const nextEnd =
    data.endDate !== undefined ? new Date(data.endDate) : quiz.endDate;
  if (nextEnd < nextStart) {
    throw ApiError.badRequest("Quiz end date cannot be earlier than start date.");
  }

  const prevShowResults = quiz.showResultsImmediately;

  if (data.title !== undefined) quiz.title = data.title.trim();
  if (data.description !== undefined) quiz.description = data.description.trim();
  if (data.instructions !== undefined) quiz.instructions = data.instructions.trim();
  if (Array.isArray(data.questions)) {
    quiz.questions = sanitizeQuestionsInput(data.questions);
  }
  if (data.durationMinutes !== undefined) {
    quiz.durationMinutes = Number(data.durationMinutes);
  }
  quiz.startDate = nextStart;
  quiz.endDate = nextEnd;
  if (data.passingMarks !== undefined) quiz.passingMarks = Number(data.passingMarks);
  if (data.maxAttempts !== undefined) quiz.maxAttempts = Number(data.maxAttempts);
  if (data.negativeMarkingEnabled !== undefined) {
    quiz.negativeMarkingEnabled = Boolean(data.negativeMarkingEnabled);
  }
  if (data.negativeMarksPerWrong !== undefined) {
    quiz.negativeMarksPerWrong = Number(data.negativeMarksPerWrong);
  }
  if (data.randomizeQuestions !== undefined) {
    quiz.randomizeQuestions = Boolean(data.randomizeQuestions);
  }
  if (data.randomizeOptions !== undefined) {
    quiz.randomizeOptions = Boolean(data.randomizeOptions);
  }
  if (data.showResultsImmediately !== undefined) {
    quiz.showResultsImmediately = Boolean(data.showResultsImmediately);
  }
  if (data.showCorrectAnswers !== undefined) {
    quiz.showCorrectAnswers = Boolean(data.showCorrectAnswers);
  }

  let shouldNotifyPublish = false;
  if (data.status !== undefined) {
    const nextStatus = data.status.toLowerCase();
    if (nextStatus === "published" && quiz.questions.length === 0) {
      throw ApiError.badRequest("A published quiz must contain at least one question.");
    }
    if (nextStatus === "published" && !quiz.publishedNotifiedAt) {
      quiz.publishedNotifiedAt = new Date();
      shouldNotifyPublish = true;
    }
    quiz.status = nextStatus;
  }

  await quiz.save();

  if (shouldNotifyPublish) {
    try {
      await notifyEnrolledStudents({
        course,
        title: "New Course Quiz Published",
        message: `"${quiz.title}" (${quiz.durationMinutes} min) has been published in ${course.title}.`,
        href: `/student/classroom/${course._id}`,
      });
    } catch (err) {
      logger.warn(`[QUIZ] Failed to notify students on update: ${err.message}`);
    }
  }

  // Notify students who have completed attempts when results are released
  if (prevShowResults === false && quiz.showResultsImmediately === true) {
    try {
      const completedAttempts = await QuizAttempt.find({
        quiz: quiz._id,
        status: { $in: ["submitted", "auto_submitted"] },
      }).distinct("student");

      await Promise.allSettled(
        completedAttempts.map((studentId) =>
          notificationsService.sendNotification({
            recipient: studentId,
            title: "Quiz Results Available",
            message: `Results for "${quiz.title}" in ${course.title} are now available.`,
            type: "Course Update",
            href: `/student/classroom/${course._id}`,
            sendEmail: false,
          })
        )
      );
    } catch (err) {
      logger.warn(`[QUIZ] Failed to notify students on result release: ${err.message}`);
    }
  }

  return mapQuizForManager(quiz);
}

async function deleteQuiz(courseIdOrSlug, quizId, user) {
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    throw ApiError.badRequest("Invalid quiz ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const deleted = await ClassroomQuiz.findOneAndDelete({
    _id: quizId,
    course: course._id,
  });
  if (!deleted) {
    throw ApiError.notFound("Quiz not found.");
  }

  await QuizAttempt.deleteMany({ quiz: deleted._id });
  return { message: "Quiz deleted successfully." };
}

async function startAttempt(courseIdOrSlug, quizId, user) {
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    throw ApiError.badRequest("Invalid quiz ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  const access = await classroomService.assertClassroomReadAccess(course, user);
  if (access.accessRole !== "student") {
    throw ApiError.forbidden("Only enrolled students can attempt course quizzes.");
  }

  const quiz = await ClassroomQuiz.findOne({
    _id: quizId,
    course: course._id,
    status: "published",
  });
  if (!quiz) {
    throw ApiError.notFound("Published quiz not found.");
  }

  if (!quiz.questions || quiz.questions.length === 0) {
    throw ApiError.badRequest("This quiz has no questions yet.");
  }

  const now = new Date();
  if (now < new Date(quiz.startDate)) {
    throw ApiError.badRequest("This quiz has not started yet.");
  }
  if (now > new Date(quiz.endDate)) {
    throw ApiError.badRequest("The availability window for this quiz has ended.");
  }

  const existingAttempts = await QuizAttempt.find({
    quiz: quiz._id,
    student: user._id,
  }).sort({ attemptNumber: 1 });

  // Auto-submit any expired in-progress attempt first
  for (const att of existingAttempts) {
    await autoSubmitIfExpired(att, quiz);
  }

  const stillActive = existingAttempts.find((a) => a.status === "in_progress");
  if (stillActive) {
    throw new ApiError(
      409,
      "You already have an active attempt in progress. Please resume it instead."
    );
  }

  if (existingAttempts.length >= (quiz.maxAttempts || 1)) {
    throw ApiError.forbidden("Maximum number of attempts reached for this quiz.");
  }

  const attemptNumber = existingAttempts.length + 1;
  const durationExpiresAt = new Date(
    now.getTime() + (Number(quiz.durationMinutes) || 30) * 60 * 1000
  );
  const expiresAt = new Date(
    Math.min(durationExpiresAt.getTime(), new Date(quiz.endDate).getTime())
  );

  const qIds = quiz.questions.map((q) => q._id);
  const questionOrder = quiz.randomizeQuestions ? shuffleArray(qIds) : qIds;
  const optionOrderMap = {};
  for (const q of quiz.questions) {
    const optIds = q.options.map((o) => o._id);
    optionOrderMap[q._id.toString()] = quiz.randomizeOptions
      ? shuffleArray(optIds)
      : optIds;
  }

  let attempt;
  try {
    attempt = await QuizAttempt.create({
      quiz: quiz._id,
      course: course._id,
      student: user._id,
      attemptNumber,
      status: "in_progress",
      startedAt: now,
      expiresAt,
      questionOrder,
      optionOrderMap,
      answers: [],
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(
        409,
        "Concurrent attempt detected. Please resume your active attempt."
      );
    }
    throw err;
  }

  return formatAttemptDetail(attempt, quiz, false);
}

async function getAttempt(courseIdOrSlug, quizId, attemptId, user) {
  if (
    !mongoose.Types.ObjectId.isValid(quizId) ||
    !mongoose.Types.ObjectId.isValid(attemptId)
  ) {
    throw ApiError.badRequest("Invalid quiz or attempt ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  const access = await classroomService.assertClassroomReadAccess(course, user);

  const quiz = await ClassroomQuiz.findOne({ _id: quizId, course: course._id });
  if (!quiz) {
    throw ApiError.notFound("Quiz not found.");
  }

  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    quiz: quiz._id,
    course: course._id,
  });
  if (!attempt) {
    throw ApiError.notFound("Quiz attempt not found.");
  }

  if (!access.isManager && attempt.student.toString() !== user._id.toString()) {
    throw ApiError.forbidden("You do not have permission to view this attempt.");
  }

  await autoSubmitIfExpired(attempt, quiz);
  return formatAttemptDetail(attempt, quiz, access.isManager);
}

async function saveAttemptAnswer(courseIdOrSlug, quizId, attemptId, data, user) {
  if (
    !mongoose.Types.ObjectId.isValid(quizId) ||
    !mongoose.Types.ObjectId.isValid(attemptId)
  ) {
    throw ApiError.badRequest("Invalid quiz or attempt ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const quiz = await ClassroomQuiz.findOne({ _id: quizId, course: course._id });
  if (!quiz) {
    throw ApiError.notFound("Quiz not found.");
  }

  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    quiz: quiz._id,
    course: course._id,
  });
  if (!attempt) {
    throw ApiError.notFound("Quiz attempt not found.");
  }
  if (attempt.student.toString() !== user._id.toString()) {
    throw ApiError.forbidden("You can only update your own quiz attempt.");
  }

  const wasAutoSubmitted = await autoSubmitIfExpired(attempt, quiz);
  if (wasAutoSubmitted || attempt.status !== "in_progress") {
    throw ApiError.badRequest(
      "This quiz attempt has already ended and answers can no longer be modified."
    );
  }

  const question = (quiz.questions || []).find(
    (q) => q._id.toString() === String(data.questionId)
  );
  if (!question) {
    throw ApiError.badRequest("Question does not belong to this quiz.");
  }

  const validOptSet = new Set(question.options.map((o) => o._id.toString()));
  const selectedIds = Array.isArray(data.selectedOptionIds)
    ? data.selectedOptionIds
        .map((id) => String(id))
        .filter((id) => validOptSet.has(id))
    : [];

  if (
    (question.type === "mcq" || question.type === "true_false") &&
    selectedIds.length > 1
  ) {
    throw ApiError.badRequest(
      "Only one option can be selected for single-choice questions."
    );
  }

  const existingIdx = attempt.answers.findIndex(
    (a) => a.questionId.toString() === question._id.toString()
  );

  if (existingIdx >= 0) {
    if (data.selectedOptionIds !== undefined) {
      attempt.answers[existingIdx].selectedOptionIds = selectedIds;
    }
    if (data.markedForReview !== undefined) {
      attempt.answers[existingIdx].markedForReview = Boolean(data.markedForReview);
    }
    attempt.answers[existingIdx].updatedAt = new Date();
  } else {
    attempt.answers.push({
      questionId: question._id,
      selectedOptionIds: selectedIds,
      markedForReview: Boolean(data.markedForReview),
      updatedAt: new Date(),
    });
  }

  await attempt.save();
  return formatAttemptDetail(attempt, quiz, false);
}

async function submitAttempt(courseIdOrSlug, quizId, attemptId, user) {
  if (
    !mongoose.Types.ObjectId.isValid(quizId) ||
    !mongoose.Types.ObjectId.isValid(attemptId)
  ) {
    throw ApiError.badRequest("Invalid quiz or attempt ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  await classroomService.assertClassroomReadAccess(course, user);

  const quiz = await ClassroomQuiz.findOne({ _id: quizId, course: course._id });
  if (!quiz) {
    throw ApiError.notFound("Quiz not found.");
  }

  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    quiz: quiz._id,
    course: course._id,
  });
  if (!attempt) {
    throw ApiError.notFound("Quiz attempt not found.");
  }
  if (attempt.student.toString() !== user._id.toString()) {
    throw ApiError.forbidden("You can only submit your own quiz attempt.");
  }

  if (attempt.status !== "in_progress") {
    return formatAttemptDetail(attempt, quiz, false);
  }

  const now = new Date();
  const isExpired = now >= new Date(attempt.expiresAt);
  evaluateAttemptAgainstQuiz(
    attempt,
    quiz,
    isExpired ? "auto_submitted" : "submitted",
    isExpired ? new Date(attempt.expiresAt) : now
  );
  await attempt.save();

  if (quiz.showResultsImmediately !== false) {
    try {
      await notificationsService.sendNotification({
        recipient: user._id,
        title: "Quiz Results Available",
        message: `You scored ${attempt.marksObtained}/${attempt.totalMarks} (${attempt.percentage}%) on "${quiz.title}".`,
        type: "Course Update",
        href: `/student/classroom/${course._id}`,
        sendEmail: false,
      });
    } catch (err) {
      logger.warn(`[QUIZ] Failed to notify student on submit: ${err.message}`);
    }
  }

  return formatAttemptDetail(attempt, quiz, false);
}

async function listQuizAttempts(courseIdOrSlug, quizId, user) {
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    throw ApiError.badRequest("Invalid quiz ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const quiz = await ClassroomQuiz.findOne({ _id: quizId, course: course._id });
  if (!quiz) {
    throw ApiError.notFound("Quiz not found.");
  }

  const attempts = await QuizAttempt.find({ quiz: quiz._id, course: course._id })
    .populate("student", "name email avatar")
    .sort({ createdAt: -1 });

  for (const att of attempts) {
    await autoSubmitIfExpired(att, quiz);
  }

  const completed = attempts.filter((a) => a.status !== "in_progress");
  const avgMarks =
    completed.length > 0
      ? Number(
          (
            completed.reduce((sum, a) => sum + (Number(a.marksObtained) || 0), 0) /
            completed.length
          ).toFixed(2)
        )
      : 0;
  const passCount = completed.filter((a) => a.isPassed).length;

  return {
    quiz: mapQuizForManager(quiz),
    stats: {
      totalAttempts: attempts.length,
      completedAttempts: completed.length,
      inProgressAttempts: attempts.length - completed.length,
      passCount,
      passRate:
        completed.length > 0
          ? Number(((passCount / completed.length) * 100).toFixed(1))
          : 0,
      averageMarks: avgMarks,
    },
    attempts: attempts.map((a) => ({
      id: a._id.toString(),
      attemptNumber: a.attemptNumber,
      status: a.status,
      student: a.student
        ? {
            id: a.student._id.toString(),
            name: a.student.name,
            email: a.student.email,
          }
        : null,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      timeTakenSeconds: a.timeTakenSeconds,
      correctCount: a.correctCount,
      incorrectCount: a.incorrectCount,
      unattemptedCount: a.unattemptedCount,
      totalMarks: a.totalMarks,
      marksObtained: a.marksObtained,
      percentage: a.percentage,
      isPassed: a.isPassed,
    })),
  };
}

async function sendQuizDeadlineReminder(courseIdOrSlug, quizId, user) {
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    throw ApiError.badRequest("Invalid quiz ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const quiz = await ClassroomQuiz.findOne({
    _id: quizId,
    course: course._id,
    status: "published",
  });
  if (!quiz) {
    throw ApiError.notFound("Published quiz not found.");
  }

  if (quiz.deadlineReminderSentAt) {
    return {
      sentCount: 0,
      alreadySent: true,
      message: "Quiz deadline reminder was already sent.",
    };
  }

  const [enrollments, attemptedStudents] = await Promise.all([
    Enrollment.find({
      course: course._id,
      status: { $in: ["active", "completed"] },
    }).select("student"),
    QuizAttempt.find({ quiz: quiz._id }).distinct("student"),
  ]);

  const attemptedSet = new Set(attemptedStudents.map((id) => id.toString()));
  const pending = enrollments
    .map((e) => e.student.toString())
    .filter((sid) => !attemptedSet.has(sid));

  await Promise.allSettled(
    pending.map((studentId) =>
      notificationsService.sendNotification({
        recipient: studentId,
        title: "Upcoming Quiz Deadline",
        message: `Reminder: "${quiz.title}" in ${course.title} closes on ${new Date(
          quiz.endDate
        ).toLocaleDateString("en-US")}.`,
        type: "Reminder",
        href: `/student/classroom/${course._id}`,
        sendEmail: false,
      })
    )
  );

  quiz.deadlineReminderSentAt = new Date();
  await quiz.save();

  return {
    sentCount: pending.length,
    alreadySent: false,
    message: `Quiz reminder sent to ${pending.length} student(s).`,
  };
}

module.exports = {
  listQuizzes,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  startAttempt,
  getAttempt,
  saveAttemptAnswer,
  submitAttempt,
  listQuizAttempts,
  sendQuizDeadlineReminder,
};
