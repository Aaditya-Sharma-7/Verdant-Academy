const { VIDEO_PROVIDER } = require("../../config/constants.config");

const VALID_STATUSES = ["draft", "published", "archived"];
const VALID_POST_KINDS = ["announcement", "notice"];
const VALID_DISCUSSION_STATUSES = ["open", "resolved"];

function detectVideoProvider(url = "") {
  const lower = String(url).toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return VIDEO_PROVIDER.YOUTUBE;
  }
  if (lower.includes("vimeo.com")) {
    return VIDEO_PROVIDER.VIMEO;
  }
  if (lower.includes("cloudinary.com")) {
    return VIDEO_PROVIDER.CLOUDINARY;
  }
  return url ? VIDEO_PROVIDER.CUSTOM : VIDEO_PROVIDER.NONE;
}

function validateRecordedClassPayload(data = {}, isUpdate = false) {
  const errors = [];
  const title = typeof data.title === "string" ? data.title.trim() : undefined;
  const videoUrl = typeof data.videoUrl === "string" ? data.videoUrl.trim() : undefined;
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : undefined;

  if (!isUpdate) {
    if (!title || title.length < 2) {
      errors.push("Recorded class title must be at least 2 characters.");
    }
    if (!videoUrl) {
      errors.push("A video URL or uploaded video is required.");
    }
  } else {
    if (title !== undefined && title.length < 2) {
      errors.push("Recorded class title must be at least 2 characters.");
    }
    if (videoUrl !== undefined && !videoUrl) {
      errors.push("Video URL cannot be empty.");
    }
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validatePostPayload(data = {}, isUpdate = false) {
  const errors = [];
  const kind = typeof data.kind === "string" ? data.kind.trim().toLowerCase() : undefined;
  const title = typeof data.title === "string" ? data.title.trim() : undefined;
  const description = typeof data.description === "string" ? data.description.trim() : undefined;
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : undefined;

  if (!isUpdate) {
    if (!kind || !VALID_POST_KINDS.includes(kind)) {
      errors.push(`Post kind must be one of: ${VALID_POST_KINDS.join(", ")}.`);
    }
    if (!title || title.length < 2) {
      errors.push("Title must be at least 2 characters.");
    }
    if (!description || description.length < 3) {
      errors.push("Description must be at least 3 characters.");
    }
  } else {
    if (kind !== undefined && !VALID_POST_KINDS.includes(kind)) {
      errors.push(`Post kind must be one of: ${VALID_POST_KINDS.join(", ")}.`);
    }
    if (title !== undefined && title.length < 2) {
      errors.push("Title must be at least 2 characters.");
    }
    if (description !== undefined && description.length < 3) {
      errors.push("Description must be at least 3 characters.");
    }
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateMaterialPayload(data = {}, isUpdate = false) {
  const errors = [];
  const title = typeof data.title === "string" ? data.title.trim() : undefined;
  const fileUrl = typeof data.fileUrl === "string" ? data.fileUrl.trim() : undefined;
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : undefined;

  if (!isUpdate) {
    if (!title || title.length < 2) {
      errors.push("Material title must be at least 2 characters.");
    }
    if (!fileUrl) {
      errors.push("A file upload or resource URL is required.");
    }
  } else {
    if (title !== undefined && title.length < 2) {
      errors.push("Material title must be at least 2 characters.");
    }
    if (fileUrl !== undefined && !fileUrl) {
      errors.push("Material file URL cannot be empty.");
    }
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateDiscussionPayload(data = {}, isUpdate = false) {
  const errors = [];
  const title = typeof data.title === "string" ? data.title.trim() : undefined;
  const description = typeof data.description === "string" ? data.description.trim() : undefined;
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : undefined;

  if (!isUpdate) {
    if (!title || title.length < 3) {
      errors.push("Question title must be at least 3 characters.");
    }
    if (!description || description.length < 3) {
      errors.push("Question description must be at least 3 characters.");
    }
  } else {
    if (title !== undefined && title.length < 3) {
      errors.push("Question title must be at least 3 characters.");
    }
    if (description !== undefined && description.length < 3) {
      errors.push("Question description must be at least 3 characters.");
    }
  }

  if (status !== undefined && !VALID_DISCUSSION_STATUSES.includes(status)) {
    errors.push(`Invalid discussion status. Allowed values: ${VALID_DISCUSSION_STATUSES.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateReplyPayload(data = {}, isUpdate = false) {
  const errors = [];
  const body = typeof data.body === "string" ? data.body.trim() : undefined;

  if (!isUpdate) {
    if (!body || body.length < 1) {
      errors.push("Reply message cannot be empty.");
    }
  } else if (body !== undefined && body.length < 1) {
    errors.push("Reply message cannot be empty.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateAssignmentPayload(data = {}, isUpdate = false) {
  const errors = [];
  const title = typeof data.title === "string" ? data.title.trim() : undefined;
  const description = typeof data.description === "string" ? data.description.trim() : undefined;
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : undefined;

  if (!isUpdate) {
    if (!title || title.length < 2) {
      errors.push("Assignment title must be at least 2 characters.");
    }
    if (!description || description.length < 3) {
      errors.push("Assignment description must be at least 3 characters.");
    }
    if (!data.startDate || Number.isNaN(new Date(data.startDate).getTime())) {
      errors.push("A valid assignment start date is required.");
    }
    if (!data.dueDate || Number.isNaN(new Date(data.dueDate).getTime())) {
      errors.push("A valid assignment due date is required.");
    }
  } else {
    if (title !== undefined && title.length < 2) {
      errors.push("Assignment title must be at least 2 characters.");
    }
    if (description !== undefined && description.length < 3) {
      errors.push("Assignment description must be at least 3 characters.");
    }
    if (data.startDate !== undefined && Number.isNaN(new Date(data.startDate).getTime())) {
      errors.push("Invalid start date.");
    }
    if (data.dueDate !== undefined && Number.isNaN(new Date(data.dueDate).getTime())) {
      errors.push("Invalid due date.");
    }
  }

  if (
    data.startDate &&
    data.dueDate &&
    !Number.isNaN(new Date(data.startDate).getTime()) &&
    !Number.isNaN(new Date(data.dueDate).getTime()) &&
    new Date(data.dueDate) < new Date(data.startDate)
  ) {
    errors.push("Due date cannot be earlier than start date.");
  }

  if (data.maxMarks !== undefined) {
    const num = Number(data.maxMarks);
    if (!Number.isFinite(num) || num < 1) {
      errors.push("Maximum marks must be at least 1.");
    }
  } else if (!isUpdate) {
    errors.push("Maximum marks is required.");
  }

  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}.`);
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateSubmissionPayload(data = {}) {
  const errors = [];
  const textResponse =
    typeof data.textResponse === "string" ? data.textResponse.trim() : "";
  const externalLink =
    typeof data.externalLink === "string" ? data.externalLink.trim() : "";
  const files = Array.isArray(data.files) ? data.files.filter((f) => f && f.url) : [];

  if (!textResponse && !externalLink && files.length === 0) {
    errors.push(
      "Please provide a text response, an external link, or at least one uploaded file."
    );
  }

  if (externalLink) {
    try {
      const parsed = new URL(externalLink);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        errors.push("External link must start with http:// or https://.");
      }
    } catch {
      errors.push("External link must be a valid URL.");
    }
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateEvaluationPayload(data = {}) {
  const errors = [];
  if (data.marksAwarded === undefined || data.marksAwarded === null || data.marksAwarded === "") {
    errors.push("Marks awarded is required.");
  } else {
    const marks = Number(data.marksAwarded);
    if (!Number.isFinite(marks) || marks < 0) {
      errors.push("Marks awarded must be a non-negative number.");
    }
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

const VALID_QUESTION_TYPES = ["mcq", "true_false", "multiple_select"];

function validateQuizPayload(data = {}, isUpdate = false) {
  const errors = [];
  const title = typeof data.title === "string" ? data.title.trim() : undefined;
  const status = typeof data.status === "string" ? data.status.trim().toLowerCase() : undefined;

  if (!isUpdate) {
    if (!title || title.length < 2) {
      errors.push("Quiz title must be at least 2 characters.");
    }
    if (!data.startDate || Number.isNaN(new Date(data.startDate).getTime())) {
      errors.push("A valid quiz start date is required.");
    }
    if (!data.endDate || Number.isNaN(new Date(data.endDate).getTime())) {
      errors.push("A valid quiz end date is required.");
    }
  } else {
    if (title !== undefined && title.length < 2) {
      errors.push("Quiz title must be at least 2 characters.");
    }
    if (data.startDate !== undefined && Number.isNaN(new Date(data.startDate).getTime())) {
      errors.push("Invalid quiz start date.");
    }
    if (data.endDate !== undefined && Number.isNaN(new Date(data.endDate).getTime())) {
      errors.push("Invalid quiz end date.");
    }
  }

  if (
    data.startDate &&
    data.endDate &&
    !Number.isNaN(new Date(data.startDate).getTime()) &&
    !Number.isNaN(new Date(data.endDate).getTime()) &&
    new Date(data.endDate) < new Date(data.startDate)
  ) {
    errors.push("Quiz end date cannot be earlier than start date.");
  }

  if (data.durationMinutes !== undefined) {
    const dur = Number(data.durationMinutes);
    if (!Number.isFinite(dur) || dur < 1) {
      errors.push("Quiz duration must be at least 1 minute.");
    }
  }
  if (data.maxAttempts !== undefined) {
    const att = Number(data.maxAttempts);
    if (!Number.isFinite(att) || att < 1) {
      errors.push("Maximum attempts must be at least 1.");
    }
  }
  if (data.passingMarks !== undefined) {
    const pm = Number(data.passingMarks);
    if (!Number.isFinite(pm) || pm < 0) {
      errors.push("Passing marks cannot be negative.");
    }
  }
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}.`);
  }

  if (Array.isArray(data.questions)) {
    if (status === "published" && data.questions.length === 0) {
      errors.push("A published quiz must contain at least one question.");
    }
    data.questions.forEach((q, idx) => {
      const num = idx + 1;
      if (!q || typeof q.questionText !== "string" || !q.questionText.trim()) {
        errors.push(`Question #${num} text is required.`);
        return;
      }
      const qType = (q.type || "mcq").toLowerCase();
      if (!VALID_QUESTION_TYPES.includes(qType)) {
        errors.push(`Question #${num} has an invalid type.`);
      }
      if (!Array.isArray(q.options) || q.options.length < 2) {
        errors.push(`Question #${num} must have at least 2 options.`);
        return;
      }
      const emptyOpt = q.options.some(
        (opt) => !opt || typeof opt.text !== "string" || !opt.text.trim()
      );
      if (emptyOpt) {
        errors.push(`Question #${num} has an empty option.`);
      }
      const correctCount = q.options.filter((opt) => Boolean(opt?.isCorrect)).length;
      if (correctCount === 0) {
        errors.push(`Question #${num} must have at least one correct option.`);
      } else if (
        (qType === "mcq" || qType === "true_false") &&
        correctCount !== 1
      ) {
        errors.push(`Question #${num} (${qType}) must have exactly one correct option.`);
      }
      const qMarks = q.marks !== undefined ? Number(q.marks) : 1;
      if (!Number.isFinite(qMarks) || qMarks < 0.5) {
        errors.push(`Question #${num} marks must be at least 0.5.`);
      }
    });
  } else if (!isUpdate && status === "published") {
    errors.push("A published quiz must contain at least one question.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateAttemptAnswerPayload(data = {}) {
  const errors = [];
  if (!data.questionId || typeof data.questionId !== "string") {
    errors.push("questionId is required.");
  }
  if (
    data.selectedOptionIds !== undefined &&
    !Array.isArray(data.selectedOptionIds)
  ) {
    errors.push("selectedOptionIds must be an array.");
  }
  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

module.exports = {
  VALID_STATUSES,
  VALID_POST_KINDS,
  VALID_DISCUSSION_STATUSES,
  VALID_QUESTION_TYPES,
  detectVideoProvider,
  validateRecordedClassPayload,
  validatePostPayload,
  validateMaterialPayload,
  validateDiscussionPayload,
  validateReplyPayload,
  validateAssignmentPayload,
  validateSubmissionPayload,
  validateEvaluationPayload,
  validateQuizPayload,
  validateAttemptAnswerPayload,
};
