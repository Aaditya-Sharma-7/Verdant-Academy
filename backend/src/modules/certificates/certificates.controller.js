const certificatesService = require("./certificates.service");
const certificatesValidation = require("./certificates.validation");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Student: Generate Certificate for completed course
 * POST /api/v1/certificates/generate/:courseId
 */
const generateCertificate = asyncHandler(async (req, res) => {
  certificatesValidation.validateCourseId(req.params.courseId);
  const certificate = await certificatesService.generateCertificate(
    req.user._id,
    req.params.courseId
  );
  return ApiResponse.success(res, 201, "Certificate issued successfully", certificate);
});

/**
 * Student: View my certificates
 * GET /api/v1/certificates/my-certificates
 */
const getMyCertificates = asyncHandler(async (req, res) => {
  const certificates = await certificatesService.getMyCertificates(req.user._id);
  return ApiResponse.success(res, 200, "Certificates retrieved successfully", certificates);
});

/**
 * Student (owner) or Admin: Get certificate detail
 * GET /api/v1/certificates/:id
 */
const getCertificateById = asyncHandler(async (req, res) => {
  certificatesValidation.validateCertificateId(req.params.id);
  const certificate = await certificatesService.getCertificateById(req.params.id, req.user);
  return ApiResponse.success(res, 200, "Certificate retrieved successfully", certificate);
});

/**
 * Student (owner) or Admin: Download certificate PDF
 * GET /api/v1/certificates/:id/pdf
 */
const downloadCertificatePdf = asyncHandler(async (req, res) => {
  certificatesValidation.validateCertificateId(req.params.id);
  const { buffer, filename } = await certificatesService.getCertificatePdf(
    req.params.id,
    req.user
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", buffer.length);

  return res.send(buffer);
});

/**
 * Public: Verify certificate by certificate number
 * GET /api/v1/certificates/verify/:certificateNumber
 */
const verifyCertificatePublic = asyncHandler(async (req, res) => {
  certificatesValidation.validateCertificateNumber(req.params.certificateNumber);
  const result = await certificatesService.verifyCertificatePublic(
    req.params.certificateNumber
  );
  return ApiResponse.success(res, 200, "Certificate verified successfully", result);
});

module.exports = {
  generateCertificate,
  getMyCertificates,
  getCertificateById,
  downloadCertificatePdf,
  verifyCertificatePublic,
};

