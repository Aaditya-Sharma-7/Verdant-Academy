const mongoose = require("mongoose");
const ApiError = require("../../utils/apiError");

function validateCourseId(courseId) {
  if (!courseId) {
    throw ApiError.badRequest("courseId is required");
  }
  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw ApiError.badRequest(`Invalid course ID format: '${courseId}'`);
  }
}

function validateCertificateId(id) {
  if (!id) {
    throw ApiError.badRequest("certificateId is required");
  }
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest(`Invalid certificate ID format: '${id}'`);
  }
}

function validateCertificateNumber(certNum) {
  if (!certNum || typeof certNum !== "string" || certNum.trim().length === 0) {
    throw ApiError.badRequest("Certificate number is required for verification");
  }
}

module.exports = {
  validateCourseId,
  validateCertificateId,
  validateCertificateNumber,
};

