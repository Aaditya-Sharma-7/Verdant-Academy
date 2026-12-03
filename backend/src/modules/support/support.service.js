const crypto = require("crypto");
const mongoose = require("mongoose");
const SupportTicket = require("../../models/SupportTicket.model");
const Course = require("../../models/Course.model");
const User = require("../../models/User.model");
const notificationsService = require("../notifications/notifications.service");
const env = require("../../config/env.config");
const logger = require("../../utils/logger");
const ApiError = require("../../utils/apiError");
const { USER_ROLES } = require("../../config/constants.config");
const { formatPaginationMeta } = require("../../utils/pagination");

function validateTicketId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid ticket ID format: '${id}'`);
  }
}

function generateTicketNumber() {
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TICK-${new Date().getFullYear()}-${rand}`;
}

/**
 * Create a new support ticket
 */
async function createTicket(userId, data, currentUser) {
  const {
    subject,
    message,
    description,
    priority = "Medium",
    category = "General",
    issueType = "general",
    courseId = null,
    courseTitle: inputCourseTitle = "",
  } = data;

  const ticketNumber = generateTicketNumber();
  const initialText = (message || description || "").trim();

  let resolvedCourseId = null;
  let resolvedCourseTitle = inputCourseTitle ? inputCourseTitle.trim() : "";
  let resolvedInstructorId = null;
  let resolvedInstructorName = "";

  if (issueType === "course" && courseId) {
    try {
      let courseDoc = null;
      if (mongoose.Types.ObjectId.isValid(courseId)) {
        courseDoc = await Course.findById(courseId).populate("instructor", "name email");
      }
      if (!courseDoc) {
        courseDoc = await Course.findOne({
          $or: [
            { slug: courseId },
            { _id: mongoose.Types.ObjectId.isValid(courseId) ? courseId : new mongoose.Types.ObjectId() },
          ],
        }).populate("instructor", "name email");
      }

      if (courseDoc) {
        resolvedCourseId = courseDoc._id;
        resolvedCourseTitle = courseDoc.title;
        if (courseDoc.instructor) {
          resolvedInstructorId = courseDoc.instructor._id || courseDoc.instructor;
          resolvedInstructorName = courseDoc.instructor.name || "";
        }
      }
    } catch (err) {
      logger.warn(`[SUPPORT] Could not resolve course ${courseId}: ${err.message}`);
    }
  }

  const ticket = new SupportTicket({
    ticketNumber,
    user: userId,
    userName: currentUser?.name || "Learner",
    userEmail: currentUser?.email || "",
    userRole: currentUser?.role || "student",
    subject: subject.trim(),
    priority,
    status: "Open",
    category,
    issueType: issueType === "course" ? "course" : "general",
    course: resolvedCourseId,
    courseTitle: resolvedCourseTitle,
    instructor: resolvedInstructorId,
    instructorName: resolvedInstructorName,
    messages: [
      {
        sender: userId,
        senderName: currentUser?.name || "Learner",
        text: initialText,
        timestamp: new Date(),
      },
    ],
  });

  await ticket.save();

  // Send Dual Notifications (In-App + Email)
  const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
  const studentName = currentUser?.name || "Student";
  const cleanSubject = subject.trim();
  const isCourseSpecific = ticket.issueType === "course" && resolvedCourseTitle;

  // 1. Notify Admins
  try {
    const admins = await User.find({ role: USER_ROLES.ADMIN });
    const adminNotifTitle = isCourseSpecific
      ? `New Course Issue: ${resolvedCourseTitle}`
      : `New Support Ticket: ${cleanSubject}`;
    const adminNotifMsg = isCourseSpecific
      ? `${studentName} reported an issue regarding course "${resolvedCourseTitle}": "${cleanSubject}".`
      : `${studentName} opened support ticket ${ticketNumber}: "${cleanSubject}".`;

    for (const admin of admins) {
      await notificationsService.sendNotification({
        recipient: admin._id,
        recipientEmail: admin.email,
        recipientName: admin.name,
        title: adminNotifTitle,
        message: adminNotifMsg,
        type: "System",
        href: "/admin/support",
        actionUrl: `${frontendUrl}/admin/support`,
        actionText: "View Support Desk",
      });
    }
  } catch (err) {
    logger.warn(`[SUPPORT] Admin notification failed: ${err.message}`);
  }

  // 2. Notify Course Instructor (if course-specific issue)
  if (isCourseSpecific && resolvedInstructorId) {
    try {
      const instructorUser = await User.findById(resolvedInstructorId);
      if (instructorUser) {
        await notificationsService.sendNotification({
          recipient: instructorUser._id,
          recipientEmail: instructorUser.email,
          recipientName: instructorUser.name,
          title: `Student Issue Reported: ${resolvedCourseTitle}`,
          message: `${studentName} reported an issue in your course "${resolvedCourseTitle}": "${cleanSubject}".`,
          type: "Feedback",
          href: "/instructor/support",
          actionUrl: `${frontendUrl}/instructor/support`,
          actionText: "View Issue",
        });
      }
    } catch (err) {
      logger.warn(`[SUPPORT] Instructor notification failed: ${err.message}`);
    }
  }

  return ticket;
}

/**
 * Get current user tickets
 */
async function getMyTickets(userId, currentUser, { limit = 50 } = {}) {
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));

  let query = { user: userId };
  if (currentUser?.role === USER_ROLES.INSTRUCTOR) {
    query = {
      $or: [
        { user: userId },
        { instructor: userId },
      ],
    };
  }

  const tickets = await SupportTicket.find(query)
    .sort({ createdAt: -1 })
    .limit(limitNum)
    .lean();

  return tickets;
}

/**
 * Get ticket by ID (Owner, Admin, or Course Instructor)
 */
async function getTicketById(ticketId, currentUser) {
  validateTicketId(ticketId);

  const ticket = await SupportTicket.findById(ticketId).populate("user", "name email role");
  if (!ticket) {
    throw ApiError.notFound("Support ticket not found");
  }

  const isOwner = ticket.user._id
    ? ticket.user._id.toString() === currentUser._id.toString()
    : ticket.user.toString() === currentUser._id.toString();
  const isInstructor = ticket.instructor && ticket.instructor.toString() === currentUser._id.toString();

  // Ownership check
  if (
    currentUser.role !== USER_ROLES.ADMIN &&
    !isOwner &&
    !isInstructor
  ) {
    throw ApiError.forbidden("You do not have permission to view this ticket");
  }

  return ticket;
}

/**
 * Add message/reply to ticket
 */
async function addTicketMessage(ticketId, text, currentUser) {
  validateTicketId(ticketId);

  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) {
    throw ApiError.notFound("Support ticket not found");
  }

  const isOwner = ticket.user.toString() === currentUser._id.toString();
  const isInstructor = ticket.instructor && ticket.instructor.toString() === currentUser._id.toString();

  // Ownership check: only owner, Admin, or assigned Instructor can reply
  if (
    currentUser.role !== USER_ROLES.ADMIN &&
    !isOwner &&
    !isInstructor
  ) {
    throw ApiError.forbidden("You do not have permission to reply to this ticket");
  }

  const senderLabel = isInstructor
    ? `${currentUser.name} (Course Instructor)`
    : currentUser.name;

  ticket.messages.push({
    sender: currentUser._id,
    senderName: senderLabel,
    text: text.trim(),
    timestamp: new Date(),
  });

  // If Admin or Instructor replies to an Open ticket, mark In Progress
  if ((currentUser.role === USER_ROLES.ADMIN || isInstructor) && ticket.status === "Open") {
    ticket.status = "In Progress";
  }

  await ticket.save();

  // Reply Notifications
  const frontendUrl = env.FRONTEND_URL || "http://localhost:3000";
  const replySnippet = text.trim().slice(0, 80);

  try {
    if (currentUser.role === USER_ROLES.ADMIN || isInstructor) {
      const studentUser = await User.findById(ticket.user);
      if (studentUser) {
        await notificationsService.sendNotification({
          recipient: studentUser._id,
          recipientEmail: studentUser.email,
          recipientName: studentUser.name,
          title: `Reply on Support Ticket ${ticket.ticketNumber}`,
          message: `${senderLabel} replied: "${replySnippet}..."`,
          type: "System",
          href: "/student/support",
          actionUrl: `${frontendUrl}/student/support`,
          actionText: "View Reply",
        });
      }
    } else if (ticket.instructor) {
      const instUser = await User.findById(ticket.instructor);
      if (instUser) {
        await notificationsService.sendNotification({
          recipient: instUser._id,
          recipientEmail: instUser.email,
          recipientName: instUser.name,
          title: `Student replied on Ticket ${ticket.ticketNumber}`,
          message: `${currentUser.name} replied on "${ticket.subject}": "${replySnippet}..."`,
          type: "Feedback",
          href: "/instructor/support",
          actionUrl: `${frontendUrl}/instructor/support`,
          actionText: "View Ticket",
        });
      }
    }
  } catch (err) {
    logger.warn(`[SUPPORT] Reply notification failed: ${err.message}`);
  }

  return ticket;
}

/**
 * Admin: Update ticket status
 */
async function updateTicketStatus(ticketId, status, adminUser) {
  validateTicketId(ticketId);

  const ticket = await SupportTicket.findById(ticketId);
  if (!ticket) {
    throw ApiError.notFound("Support ticket not found");
  }

  ticket.status = status;
  if (status.toLowerCase() === "closed") {
    ticket.resolvedAt = new Date();
  }
  await ticket.save();

  return ticket;
}

/**
 * Admin: List all tickets with filtering and pagination
 */
async function listAllTickets(adminUser, { status = "", priority = "", category = "", page = 1, limit = 20 } = {}) {
  const query = {};

  if (status) query.status = status;
  if (priority) query.priority = priority;
  if (category) query.category = category;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, tickets] = await Promise.all([
    SupportTicket.countDocuments(query),
    SupportTicket.find(query)
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    tickets,
    pagination: formatPaginationMeta(total, pageNum, limitNum),
  };
}

module.exports = {
  createTicket,
  getMyTickets,
  getTicketById,
  addTicketMessage,
  updateTicketStatus,
  listAllTickets,
};

