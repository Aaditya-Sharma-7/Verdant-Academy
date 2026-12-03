const express = require("express");
const certificatesController = require("./certificates.controller");
const { authenticate } = require("../../middleware/authenticate.middleware");
const { authorize } = require("../../middleware/authorize.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

/**
 * Public: Verify certificate by certificate number
 * GET /api/v1/certificates/verify/:certificateNumber
 */
router.get("/verify/:certificateNumber", certificatesController.verifyCertificatePublic);

/**
 * Student / Protected Certificate Operations
 */
router.post(
  "/generate/:courseId",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  certificatesController.generateCertificate
);

router.get(
  "/my-certificates",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  certificatesController.getMyCertificates
);

router.get(
  "/:id",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  certificatesController.getCertificateById
);

router.get(
  "/:id/pdf",
  authenticate,
  authorize(USER_ROLES.STUDENT, USER_ROLES.ADMIN),
  certificatesController.downloadCertificatePdf
);

module.exports = router;

