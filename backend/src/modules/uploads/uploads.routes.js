const express = require("express");
const uploadsController = require("./uploads.controller");
const { requireRoleOr404 } = require("../../middleware/authorize.middleware");
const {
  uploadSingleImage,
  uploadSingleResource,
  uploadSingleVideo,
} = require("../../middleware/upload.middleware");
const { USER_ROLES } = require("../../config/constants.config");

const router = express.Router();

// All upload endpoints require authentication and instructor or admin role; return 404 if unauthorized
router.use(requireRoleOr404(USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR));

/**
 * POST /api/v1/uploads/image
 * Upload image asset (thumbnails, avatars, course pictures)
 */
router.post("/image", uploadSingleImage("file"), uploadsController.uploadImage);

/**
 * POST /api/v1/uploads/resource
 * Upload downloadable resource (PDFs, notes)
 */
router.post("/resource", uploadSingleResource("file"), uploadsController.uploadResource);

/**
 * POST /api/v1/uploads/video
 * Upload recorded video file (mp4, webm, mov)
 */
router.post("/video", uploadSingleVideo("file"), uploadsController.uploadVideo);

/**
 * POST /api/v1/uploads/video-ref
 * Register and validate an external video reference
 */
router.post("/video-ref", uploadsController.registerVideoReference);

/**
 * DELETE /api/v1/uploads
 * Delete media asset from Cloudinary
 */
router.delete("/", uploadsController.deleteMedia);

module.exports = router;
