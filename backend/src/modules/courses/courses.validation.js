const mongoose = require("mongoose");
const { COURSE_LEVEL, COURSE_STATUS } = require("../../config/constants.config");

function validateOptionalCourseFields(data = {}, errors = []) {
  if (data.durationHours !== undefined) {
    const hrs = Number(data.durationHours);
    if (isNaN(hrs) || hrs < 0) {
      errors.push("Course duration hours cannot be negative.");
    }
  }
  if (data.techStack !== undefined && !Array.isArray(data.techStack)) {
    errors.push("Technology stack must be an array.");
  }
  if (data.projects !== undefined && !Array.isArray(data.projects)) {
    errors.push("Projects must be an array.");
  }
  if (data.faqs !== undefined && !Array.isArray(data.faqs)) {
    errors.push("FAQs must be an array.");
  }
  if (data.longDescription !== undefined && !Array.isArray(data.longDescription)) {
    errors.push("Long description must be an array of paragraphs.");
  }
  if (data.learningOutcomes !== undefined && !Array.isArray(data.learningOutcomes)) {
    errors.push("Learning outcomes must be an array.");
  }
  if (data.requirements !== undefined && !Array.isArray(data.requirements)) {
    errors.push("Requirements must be an array.");
  }
  if (data.plannedModules !== undefined && !Array.isArray(data.plannedModules)) {
    errors.push("Planned modules must be an array.");
  }
}

function validateCreateCourse(data = {}) {
  const errors = [];
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const category = data.category ? String(data.category).trim() : "";
  const price = data.price !== undefined ? Number(data.price) : undefined;
  const level = typeof data.level === "string" ? data.level.trim().toLowerCase() : "";

  if (!title || title.length < 3) {
    errors.push("Course title must be at least 3 characters.");
  }
  if (title.length > 200) {
    errors.push("Course title cannot exceed 200 characters.");
  }

  if (!description || description.length < 10) {
    errors.push("Course description must be at least 10 characters long.");
  }

  if (!category) {
    errors.push("Course category is required.");
  }

  if (price === undefined || isNaN(price) || price < 0) {
    errors.push("A valid non-negative course price is required.");
  }

  if (
    level &&
    ![
      COURSE_LEVEL.BEGINNER,
      COURSE_LEVEL.INTERMEDIATE,
      COURSE_LEVEL.ADVANCED,
      COURSE_LEVEL.ALL_LEVELS,
    ].includes(level)
  ) {
    errors.push("Invalid course level specified.");
  }

  validateOptionalCourseFields(data, errors);

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateUpdateCourse(data = {}) {
  const errors = [];
  const title = typeof data.title === "string" ? data.title.trim() : undefined;
  const description = typeof data.description === "string" ? data.description.trim() : undefined;
  const price = data.price !== undefined ? Number(data.price) : undefined;
  const level = typeof data.level === "string" ? data.level.trim().toLowerCase() : undefined;
  const discount = data.discount !== undefined ? Number(data.discount) : undefined;

  if (title !== undefined) {
    if (title.length < 3) {
      errors.push("Course title must be at least 3 characters.");
    }
    if (title.length > 200) {
      errors.push("Course title cannot exceed 200 characters.");
    }
  }

  if (description !== undefined && description.length < 10) {
    errors.push("Course description must be at least 10 characters long.");
  }

  if (price !== undefined && (isNaN(price) || price < 0)) {
    errors.push("Course price cannot be negative.");
  }

  if (discount !== undefined && (isNaN(discount) || discount < 0 || discount > 100)) {
    errors.push("Discount percentage must be between 0 and 100.");
  }

  if (
    level !== undefined &&
    ![
      COURSE_LEVEL.BEGINNER,
      COURSE_LEVEL.INTERMEDIATE,
      COURSE_LEVEL.ADVANCED,
      COURSE_LEVEL.ALL_LEVELS,
    ].includes(level)
  ) {
    errors.push("Invalid course level specified.");
  }

  validateOptionalCourseFields(data, errors);

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

function validateRejectCourse(data = {}) {
  const errors = [];
  const rejectionReason =
    typeof data.rejectionReason === "string" ? data.rejectionReason.trim() : "";

  if (!rejectionReason || rejectionReason.length < 5) {
    errors.push("A rejection reason of at least 5 characters is required.");
  }

  return {
    isValid: errors.length === 0,
    message: errors[0] || "Validation succeeded",
    errors,
  };
}

module.exports = {
  validateCreateCourse,
  validateUpdateCourse,
  validateRejectCourse,
};

