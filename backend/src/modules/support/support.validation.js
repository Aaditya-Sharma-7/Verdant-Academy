const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateTicketId(id) {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid ticket ID format: '${id}'`);
  }
}

function validateCreateTicket(data) {
  const errors = [];
  const { subject, message, description, issueType } = data;

  if (!subject || typeof subject !== "string" || subject.trim().length < 3) {
    errors.push("Ticket subject is required and must be at least 3 characters");
  } else if (subject.trim().length > 200) {
    errors.push("Subject cannot exceed 200 characters");
  }

  const initialMsg = message || description;
  if (!initialMsg || typeof initialMsg !== "string" || initialMsg.trim().length === 0) {
    errors.push("Ticket message or description is required");
  }

  if (issueType && !["general", "course"].includes(issueType)) {
    errors.push("Invalid issueType. Allowed: general, course");
  }

  if (errors.length > 0) {
    throw ApiError.badRequest("Support ticket validation failed", errors);
  }
}

function validateAddMessage(data) {
  const { message, text } = data;
  const msgText = message || text;
  if (!msgText || typeof msgText !== "string" || msgText.trim().length === 0) {
    throw ApiError.badRequest("Message text is required");
  }
}

function validateTicketStatus(data) {
  const { status } = data;
  const allowed = ["Open", "In Progress", "Closed", "open", "in_progress", "closed"];
  if (!status || !allowed.includes(status)) {
    throw ApiError.badRequest(`Invalid status: '${status}'. Allowed: Open, In Progress, Closed`);
  }
}

module.exports = {
  validateTicketId,
  validateCreateTicket,
  validateAddMessage,
  validateTicketStatus,
};

