const uploadsService = require("./uploads.service");
const ApiResponse = require("../../utils/apiResponse");
const asyncHandler = require("../../utils/asyncHandler");

/**
 * Upload Image
 * POST /api/v1/uploads/image
 */
const uploadImage = asyncHandler(async (req, res) => {
  const folder = req.body.folder || "courses";
  const result = await uploadsService.uploadImage(req.file, req.user, { folder });

  return ApiResponse.success(
    res,
    201,
    "Image uploaded successfully",
    result
  );
});

/**
 * Upload Resource (PDF/Document)
 * POST /api/v1/uploads/resource
 */
const uploadResource = asyncHandler(async (req, res) => {
  const folder = req.body.folder || "resources";
  const result = await uploadsService.uploadResource(req.file, req.user, { folder });

  return ApiResponse.success(
    res,
    201,
    "Resource uploaded successfully",
    result
  );
});

/**
 * Upload Recorded Video
 * POST /api/v1/uploads/video
 */
const uploadVideo = asyncHandler(async (req, res) => {
  const folder = req.body.folder || "videos";
  const result = await uploadsService.uploadVideo(req.file, req.user, {
    folder,
    courseId: req.body.courseId,
    lessonId: req.body.lessonId,
    duration: req.body.duration,
  });

  return ApiResponse.success(
    res,
    201,
    "Video uploaded successfully",
    result
  );
});

/**
 * Register external video reference
 * POST /api/v1/uploads/video-ref
 */
const registerVideoReference = asyncHandler(async (req, res) => {
  const result = uploadsService.registerVideoReference(req.body);

  return ApiResponse.success(
    res,
    200,
    "External video reference verified and registered",
    result
  );
});

/**
 * Delete uploaded asset
 * DELETE /api/v1/uploads
 */
const deleteMedia = asyncHandler(async (req, res) => {
  const { publicId, resourceType } = req.body;
  const result = await uploadsService.deleteMedia(publicId, resourceType, req.user);

  return ApiResponse.success(
    res,
    200,
    "Media asset deleted successfully",
    result
  );
});

module.exports = {
  uploadImage,
  uploadResource,
  uploadVideo,
  registerVideoReference,
  deleteMedia,
};
