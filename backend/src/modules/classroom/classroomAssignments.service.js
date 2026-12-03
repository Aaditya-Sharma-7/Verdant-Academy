const mongoose = require("mongoose");
const ClassroomAssignment = require("../../models/ClassroomAssignment.model");
const AssignmentSubmission = require("../../models/AssignmentSubmission.model");
const Enrollment = require("../../models/Enrollment.model");
const classroomService = require("./classroom.service");
const notificationsService = require("../notifications/notifications.service");
const ApiError = require("../../utils/apiError");
const logger = require("../../utils/logger");

function sanitizeAttachments(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && item.url && String(item.url).trim())
    .map((item) => ({
      title: String(item.title || "Attachment").trim(),
      url: String(item.url).trim(),
      publicId: String(item.publicId || "").trim(),
      fileType: String(item.fileType || "").trim(),
    }));
}

function sanitizeSubmissionFiles(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && item.url && String(item.url).trim())
    .map((item) => ({
      title: String(item.title || "Submission File").trim(),
      url: String(item.url).trim(),
      publicId: String(item.publicId || "").trim(),
      fileType: String(item.fileType || "").trim(),
      fileSize: Number(item.fileSize) || 0,
    }));
}

function mapUserSummary(user) {
  if (!user) return null;
  if (typeof user === "object" && user._id) {
    return {
      id: user._id.toString(),
      name: user.name || "User",
      email: user.email || "",
      avatar: user.avatar || "",
      role: user.role || "student",
    };
  }
  return { id: user.toString(), name: "User", email: "", avatar: "", role: "student" };
}

function getAvailabilityState(assignment) {
  const now = new Date();
  const start = new Date(assignment.startDate);
  const due = new Date(assignment.dueDate);
  if (now < start) return "upcoming";
  if (now > due) return "past_due";
  return "open";
}

function mapSubmission(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    assignmentId: doc.assignment.toString(),
    courseId: doc.course.toString(),
    student: mapUserSummary(doc.student),
    status: doc.status,
    textResponse: doc.textResponse || "",
    externalLink: doc.externalLink || "",
    files: Array.isArray(doc.files) ? doc.files : [],
    submittedAt: doc.submittedAt,
    attemptNumber: doc.attemptNumber || 1,
    isLate: Boolean(doc.isLate),
    history: Array.isArray(doc.history) ? doc.history : [],
    marksAwarded: doc.marksAwarded ?? null,
    feedback: doc.feedback || "",
    evaluatedBy: doc.evaluatedBy ? mapUserSummary(doc.evaluatedBy) : null,
    evaluatedAt: doc.evaluatedAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function mapAssignment(doc, extra = {}) {
  return {
    id: doc._id.toString(),
    courseId: doc.course.toString(),
    title: doc.title,
    description: doc.description,
    instructions: doc.instructions || "",
    attachments: Array.isArray(doc.attachments) ? doc.attachments : [],
    startDate: doc.startDate,
    dueDate: doc.dueDate,
    maxMarks: doc.maxMarks,
    allowResubmission: Boolean(doc.allowResubmission),
    allowLateSubmission: doc.allowLateSubmission !== false,
    status: doc.status || "published",
    availabilityState: getAvailabilityState(doc),
    createdBy: doc.createdBy ? mapUserSummary(doc.createdBy) : null,
    deadlineReminderSentAt: doc.deadlineReminderSentAt || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    ...extra,
  };
}

async function notifyEnrolledStudents({ course, title, message, href }) {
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
        type: "Course Update",
        href,
        sendEmail: false,
      })
    )
  );
}

async function listAssignments(courseIdOrSlug, user) {
  const course = await classroomService.resolveCourse(courseIdOrSlug);
  const access = await classroomService.assertClassroomReadAccess(course, user);

  const query = { course: course._id };
  if (!access.isManager) {
    query.status = "published";
  }

  const assignments = await ClassroomAssignment.find(query)
    .populate("createdBy", "name role")
    .sort({ dueDate: 1, createdAt: -1 });

  if (!access.isManager) {
    const assignmentIds = assignments.map((a) => a._id);
    const submissions = await AssignmentSubmission.find({
      assignment: { $in: assignmentIds },
      student: user._id,
    }).populate("evaluatedBy", "name role");

    const subMap = new Map(
      submissions.map((s) => [s.assignment.toString(), mapSubmission(s)])
    );

    return {
      accessRole: access.accessRole,
      isManager: false,
      assignments: assignments.map((a) => {
        const mySubmission = subMap.get(a._id.toString()) || null;
        const availability = getAvailabilityState(a);
        const alreadySubmitted = Boolean(mySubmission);
        const canSubmit =
          availability !== "upcoming" &&
          (availability !== "past_due" || a.allowLateSubmission !== false) &&
          (!alreadySubmitted || Boolean(a.allowResubmission));

        return mapAssignment(a, {
          mySubmission,
          submissionStatus: mySubmission ? mySubmission.status : "not_submitted",
          canSubmit,
        });
      }),
    };
  }

  // Manager view: include per-assignment submission stats
  const [totalEnrolled, allSubmissions] = await Promise.all([
    Enrollment.countDocuments({
      course: course._id,
      status: { $in: ["active", "completed"] },
    }),
    AssignmentSubmission.find({ course: course._id }).select(
      "assignment status"
    ),
  ]);

  const statsMap = new Map();
  for (const sub of allSubmissions) {
    const key = sub.assignment.toString();
    if (!statsMap.has(key)) {
      statsMap.set(key, {
        submitted: 0,
        late: 0,
        evaluated: 0,
        totalSubmissions: 0,
      });
    }
    const bucket = statsMap.get(key);
    bucket.totalSubmissions += 1;
    if (sub.status === "submitted") bucket.submitted += 1;
    else if (sub.status === "late") bucket.late += 1;
    else if (sub.status === "evaluated") bucket.evaluated += 1;
  }

  return {
    accessRole: access.accessRole,
    isManager: true,
    assignments: assignments.map((a) => {
      const bucket = statsMap.get(a._id.toString()) || {
        submitted: 0,
        late: 0,
        evaluated: 0,
        totalSubmissions: 0,
      };
      const pendingEvaluation = bucket.submitted + bucket.late;
      const notSubmitted = Math.max(0, totalEnrolled - bucket.totalSubmissions);
      return mapAssignment(a, {
        submissionStats: {
          totalEnrolled,
          totalSubmissions: bucket.totalSubmissions,
          submitted: bucket.submitted,
          late: bucket.late,
          evaluated: bucket.evaluated,
          pendingEvaluation,
          notSubmitted,
        },
      });
    }),
  };
}

async function createAssignment(courseIdOrSlug, data, user) {
  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const status = (data.status || "published").toLowerCase();
  const assignment = await ClassroomAssignment.create({
    course: course._id,
    createdBy: user._id,
    title: data.title.trim(),
    description: data.description.trim(),
    instructions: (data.instructions || "").trim(),
    attachments: sanitizeAttachments(data.attachments),
    startDate: new Date(data.startDate),
    dueDate: new Date(data.dueDate),
    maxMarks: Number(data.maxMarks) || 100,
    allowResubmission: Boolean(data.allowResubmission),
    allowLateSubmission: data.allowLateSubmission !== false,
    status,
    publishedNotifiedAt: status === "published" ? new Date() : null,
  });

  if (status === "published") {
    try {
      await notifyEnrolledStudents({
        course,
        title: "New Course Assignment Published",
        message: `"${assignment.title}" has been published in ${course.title}. Due ${new Date(
          assignment.dueDate
        ).toLocaleDateString("en-US")}.`,
        href: `/student/classroom/${course._id}`,
      });
    } catch (err) {
      logger.warn(`[ASSIGNMENT] Failed to notify students: ${err.message}`);
    }
  }

  const populated = await ClassroomAssignment.findById(assignment._id).populate(
    "createdBy",
    "name role"
  );
  return mapAssignment(populated);
}

async function updateAssignment(courseIdOrSlug, assignmentId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw ApiError.badRequest("Invalid assignment ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const assignment = await ClassroomAssignment.findOne({
    _id: assignmentId,
    course: course._id,
  });
  if (!assignment) {
    throw ApiError.notFound("Assignment not found.");
  }

  const nextStart =
    data.startDate !== undefined ? new Date(data.startDate) : assignment.startDate;
  const nextDue =
    data.dueDate !== undefined ? new Date(data.dueDate) : assignment.dueDate;
  if (nextDue < nextStart) {
    throw ApiError.badRequest("Due date cannot be earlier than start date.");
  }

  if (data.title !== undefined) assignment.title = data.title.trim();
  if (data.description !== undefined) assignment.description = data.description.trim();
  if (data.instructions !== undefined) assignment.instructions = data.instructions.trim();
  if (data.attachments !== undefined) {
    assignment.attachments = sanitizeAttachments(data.attachments);
  }
  assignment.startDate = nextStart;
  assignment.dueDate = nextDue;
  if (data.maxMarks !== undefined) assignment.maxMarks = Number(data.maxMarks);
  if (data.allowResubmission !== undefined) {
    assignment.allowResubmission = Boolean(data.allowResubmission);
  }
  if (data.allowLateSubmission !== undefined) {
    assignment.allowLateSubmission = Boolean(data.allowLateSubmission);
  }

  let shouldNotifyPublish = false;
  if (data.status !== undefined) {
    const nextStatus = data.status.toLowerCase();
    if (nextStatus === "published" && !assignment.publishedNotifiedAt) {
      assignment.publishedNotifiedAt = new Date();
      shouldNotifyPublish = true;
    }
    assignment.status = nextStatus;
  }

  await assignment.save();

  if (shouldNotifyPublish) {
    try {
      await notifyEnrolledStudents({
        course,
        title: "New Course Assignment Published",
        message: `"${assignment.title}" has been published in ${course.title}.`,
        href: `/student/classroom/${course._id}`,
      });
    } catch (err) {
      logger.warn(`[ASSIGNMENT] Failed to notify students on publish: ${err.message}`);
    }
  }

  const populated = await ClassroomAssignment.findById(assignment._id).populate(
    "createdBy",
    "name role"
  );
  return mapAssignment(populated);
}

async function deleteAssignment(courseIdOrSlug, assignmentId, user) {
  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw ApiError.badRequest("Invalid assignment ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const deleted = await ClassroomAssignment.findOneAndDelete({
    _id: assignmentId,
    course: course._id,
  });
  if (!deleted) {
    throw ApiError.notFound("Assignment not found.");
  }

  await AssignmentSubmission.deleteMany({ assignment: deleted._id });
  return { message: "Assignment deleted successfully." };
}

async function submitAssignment(courseIdOrSlug, assignmentId, data, user) {
  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw ApiError.badRequest("Invalid assignment ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  const access = await classroomService.assertClassroomReadAccess(course, user);
  if (access.accessRole !== "student") {
    throw ApiError.forbidden("Only enrolled students can submit assignments.");
  }

  const assignment = await ClassroomAssignment.findOne({
    _id: assignmentId,
    course: course._id,
    status: "published",
  });
  if (!assignment) {
    throw ApiError.notFound("Published assignment not found.");
  }

  const now = new Date();
  if (now < new Date(assignment.startDate)) {
    throw ApiError.badRequest(
      "This assignment is not open for submissions before its start date."
    );
  }

  const isLate = now > new Date(assignment.dueDate);
  if (isLate && assignment.allowLateSubmission === false) {
    throw ApiError.badRequest(
      "The assignment deadline has passed and late submissions are closed."
    );
  }

  const textResponse =
    typeof data.textResponse === "string" ? data.textResponse.trim() : "";
  const externalLink =
    typeof data.externalLink === "string" ? data.externalLink.trim() : "";
  const files = sanitizeSubmissionFiles(data.files);

  let submission = await AssignmentSubmission.findOne({
    assignment: assignment._id,
    student: user._id,
  });

  if (submission) {
    if (!assignment.allowResubmission) {
      throw ApiError.forbidden("Resubmission is not allowed for this assignment.");
    }

    submission.history.push({
      attemptNumber: submission.attemptNumber,
      textResponse: submission.textResponse,
      externalLink: submission.externalLink,
      files: submission.files,
      submittedAt: submission.submittedAt,
      isLate: submission.isLate,
      marksAwarded: submission.marksAwarded,
      feedback: submission.feedback,
      evaluatedAt: submission.evaluatedAt,
    });

    submission.attemptNumber += 1;
    submission.textResponse = textResponse;
    submission.externalLink = externalLink;
    submission.files = files;
    submission.submittedAt = now;
    submission.isLate = isLate;
    submission.status = isLate ? "late" : "submitted";
    submission.marksAwarded = null;
    submission.feedback = "";
    submission.evaluatedBy = null;
    submission.evaluatedAt = null;
    await submission.save();
  } else {
    submission = await AssignmentSubmission.create({
      assignment: assignment._id,
      course: course._id,
      student: user._id,
      status: isLate ? "late" : "submitted",
      textResponse,
      externalLink,
      files,
      submittedAt: now,
      attemptNumber: 1,
      isLate,
    });
  }

  // Notify course instructor when student submits
  const instructorId =
    course.instructor?._id?.toString() || course.instructor?.toString();
  if (instructorId && instructorId !== user._id.toString()) {
    try {
      await notificationsService.sendNotification({
        recipient: instructorId,
        title: "New Assignment Submission",
        message: `${user.name || "A student"} submitted "${assignment.title}" (${
          isLate ? "Late" : "On Time"
        }) in ${course.title}.`,
        type: "Course Update",
        href: `/instructor/courses/${course._id}/classroom`,
        sendEmail: false,
      });
    } catch (err) {
      logger.warn(`[ASSIGNMENT] Failed to notify instructor: ${err.message}`);
    }
  }

  const populated = await AssignmentSubmission.findById(submission._id)
    .populate("student", "name email avatar role")
    .populate("evaluatedBy", "name role");
  return mapSubmission(populated);
}

async function listAssignmentSubmissions(
  courseIdOrSlug,
  assignmentId,
  queryParams = {},
  user
) {
  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw ApiError.badRequest("Invalid assignment ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const assignment = await ClassroomAssignment.findOne({
    _id: assignmentId,
    course: course._id,
  });
  if (!assignment) {
    throw ApiError.notFound("Assignment not found.");
  }

  const [enrollments, submissions] = await Promise.all([
    Enrollment.find({
      course: course._id,
      status: { $in: ["active", "completed"] },
    }).populate("student", "name email avatar role"),
    AssignmentSubmission.find({
      assignment: assignment._id,
      course: course._id,
    })
      .populate("student", "name email avatar role")
      .populate("evaluatedBy", "name role")
      .sort({ submittedAt: -1 }),
  ]);

  const submissionByStudent = new Map(
    submissions.map((s) => [s.student._id.toString(), mapSubmission(s)])
  );

  const combined = [];
  const seenStudentIds = new Set();

  for (const sub of submissions) {
    const sid = sub.student._id.toString();
    seenStudentIds.add(sid);
    combined.push(mapSubmission(sub));
  }

  for (const enr of enrollments) {
    if (!enr.student) continue;
    const sid = enr.student._id.toString();
    if (seenStudentIds.has(sid) || submissionByStudent.has(sid)) continue;

    combined.push({
      id: `pending-${sid}`,
      assignmentId: assignment._id.toString(),
      courseId: course._id.toString(),
      student: mapUserSummary(enr.student),
      status: "not_submitted",
      textResponse: "",
      externalLink: "",
      files: [],
      submittedAt: null,
      attemptNumber: 0,
      isLate: false,
      history: [],
      marksAwarded: null,
      feedback: "",
      evaluatedBy: null,
      evaluatedAt: null,
      createdAt: null,
      updatedAt: null,
    });
  }

  const stats = {
    total: combined.length,
    notSubmitted: combined.filter((s) => s.status === "not_submitted").length,
    submitted: combined.filter((s) => s.status === "submitted").length,
    late: combined.filter((s) => s.status === "late").length,
    evaluated: combined.filter((s) => s.status === "evaluated").length,
    pendingEvaluation: combined.filter(
      (s) => s.status === "submitted" || s.status === "late"
    ).length,
  };

  const filter = String(queryParams.status || "all").toLowerCase();
  const filtered = combined.filter((s) => {
    if (filter === "all") return true;
    if (filter === "pending") return s.status === "submitted" || s.status === "late";
    return s.status === filter;
  });

  return {
    assignment: mapAssignment(assignment),
    stats,
    submissions: filtered,
  };
}

async function evaluateSubmission(
  courseIdOrSlug,
  assignmentId,
  submissionId,
  data,
  user
) {
  if (
    !mongoose.Types.ObjectId.isValid(assignmentId) ||
    !mongoose.Types.ObjectId.isValid(submissionId)
  ) {
    throw ApiError.badRequest("Invalid assignment or submission ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const assignment = await ClassroomAssignment.findOne({
    _id: assignmentId,
    course: course._id,
  });
  if (!assignment) {
    throw ApiError.notFound("Assignment not found.");
  }

  const marksAwarded = Number(data.marksAwarded);
  if (marksAwarded > assignment.maxMarks) {
    throw ApiError.badRequest(
      `Marks awarded (${marksAwarded}) cannot exceed maximum marks (${assignment.maxMarks}).`
    );
  }

  const submission = await AssignmentSubmission.findOne({
    _id: submissionId,
    assignment: assignment._id,
    course: course._id,
  });
  if (!submission) {
    throw ApiError.notFound("Submission not found.");
  }

  submission.marksAwarded = marksAwarded;
  submission.feedback = typeof data.feedback === "string" ? data.feedback.trim() : "";
  submission.status = "evaluated";
  submission.evaluatedBy = user._id;
  submission.evaluatedAt = new Date();
  await submission.save();

  // Notify student that assignment was evaluated
  try {
    await notificationsService.sendNotification({
      recipient: submission.student,
      title: "Assignment Evaluated",
      message: `Your submission for "${assignment.title}" was evaluated: ${marksAwarded}/${assignment.maxMarks} marks.`,
      type: "Course Update",
      href: `/student/classroom/${course._id}`,
      sendEmail: false,
    });
  } catch (err) {
    logger.warn(`[ASSIGNMENT] Failed to notify student on evaluation: ${err.message}`);
  }

  const populated = await AssignmentSubmission.findById(submission._id)
    .populate("student", "name email avatar role")
    .populate("evaluatedBy", "name role");
  return mapSubmission(populated);
}

async function sendDeadlineReminder(courseIdOrSlug, assignmentId, user) {
  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw ApiError.badRequest("Invalid assignment ID.");
  }

  const course = await classroomService.resolveCourse(courseIdOrSlug);
  classroomService.assertCourseManager(course, user);

  const assignment = await ClassroomAssignment.findOne({
    _id: assignmentId,
    course: course._id,
    status: "published",
  });
  if (!assignment) {
    throw ApiError.notFound("Published assignment not found.");
  }

  if (assignment.deadlineReminderSentAt) {
    return {
      sentCount: 0,
      alreadySent: true,
      message: "Deadline reminder was already sent for this assignment.",
    };
  }

  const [enrollments, submissions] = await Promise.all([
    Enrollment.find({
      course: course._id,
      status: { $in: ["active", "completed"] },
    }).select("student"),
    AssignmentSubmission.find({ assignment: assignment._id }).select("student"),
  ]);

  const submittedStudentIds = new Set(submissions.map((s) => s.student.toString()));
  const pendingStudents = enrollments
    .map((e) => e.student.toString())
    .filter((sid) => !submittedStudentIds.has(sid));

  await Promise.allSettled(
    pendingStudents.map((studentId) =>
      notificationsService.sendNotification({
        recipient: studentId,
        title: "Assignment Deadline Reminder",
        message: `Reminder: "${assignment.title}" in ${course.title} is due on ${new Date(
          assignment.dueDate
        ).toLocaleDateString("en-US")}.`,
        type: "Reminder",
        href: `/student/classroom/${course._id}`,
        sendEmail: false,
      })
    )
  );

  assignment.deadlineReminderSentAt = new Date();
  await assignment.save();

  return {
    sentCount: pendingStudents.length,
    alreadySent: false,
    message: `Deadline reminder sent to ${pendingStudents.length} student(s).`,
  };
}

module.exports = {
  listAssignments,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  submitAssignment,
  listAssignmentSubmissions,
  evaluateSubmission,
  sendDeadlineReminder,
};
