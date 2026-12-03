const fs = require("fs");
const mongoose = require("mongoose");
const cloudinaryService = require("../../services/cloudinary.service");
const { validateVideoReference } = require("./uploads.validation");
const Upload = require("../../models/Upload.model");
const ApiError = require("../../utils/apiError");
const { USER_ROLES } = require("../../config/constants.config");

class UploadsService {
  /**
   * Upload an image to Cloudinary and track ownership in Upload model
   */
  async uploadImage(file, user, options = {}) {
    if (!file || !file.buffer) {
      throw ApiError.badRequest("No image file uploaded");
    }

    const folder = options.folder || "verdant_academy/courses";
    const result = await cloudinaryService.uploadImage(file.buffer, {
      folder,
      filename: `img_${Date.now()}`,
    });

    if (user && user._id) {
      await Upload.create({
        publicId: result.publicId,
        resourceType: "image",
        uploadedBy: user._id,
        url: result.url,
        secureUrl: result.secureUrl || result.url,
        bytes: result.bytes || 0,
        format: result.format || "",
        folder,
      });
    }

    return result;
  }

  /**
   * Upload a resource (PDF / document) to Cloudinary and track ownership
   */
  async uploadResource(file, user, options = {}) {
    if (!file || !file.buffer) {
      throw ApiError.badRequest("No resource file uploaded");
    }

    const folder = options.folder || "verdant_academy/resources";
    const result = await cloudinaryService.uploadResource(file.buffer, {
      folder,
      filename: `doc_${Date.now()}`,
    });

    if (user && user._id) {
      await Upload.create({
        publicId: result.publicId,
        resourceType: "raw",
        uploadedBy: user._id,
        url: result.url,
        secureUrl: result.secureUrl || result.url,
        bytes: result.bytes || 0,
        format: result.format || "pdf",
        folder,
      });
    }

    return result;
  }

  /**
   * Upload a recorded video to Cloudinary and track ownership
   */
  async uploadVideo(file, user, options = {}) {
    if (!file || (!file.path && !file.buffer)) {
      throw ApiError.badRequest("No video file uploaded");
    }

    const folder = options.folder || "verdant_academy/videos";
    try {
      const result = await cloudinaryService.uploadVideo(file.path || file.buffer, {
        folder,
        filename: `vid_${Date.now()}`,
        bytes: file.size,
      });

      if (user && user._id) {
        const courseRef =
          options.courseId && mongoose.Types.ObjectId.isValid(options.courseId)
            ? options.courseId
            : null;
        const lessonRef =
          options.lessonId && mongoose.Types.ObjectId.isValid(options.lessonId)
            ? options.lessonId
            : null;
        const parsedDuration = Math.max(
          0,
          Number(result.duration ?? options.duration ?? 0) || 0
        );

        await Upload.create({
          publicId: result.publicId,
          resourceType: "video",
          uploadedBy: user._id,
          url: result.url,
          secureUrl: result.secureUrl || result.url,
          bytes: result.bytes || file.size || 0,
          format: result.format || "mp4",
          folder,
          originalFilename:
            typeof file.originalname === "string" ? file.originalname.trim() : "",
          duration: parsedDuration,
          course: courseRef,
          lesson: lessonRef,
        });
      }

      return result;
    } finally {
      if (file.path) {
        await fs.promises.unlink(file.path).catch(() => {});
      }
    }
  }

  /**
   * Validate and register a secure external video reference
   */
  registerVideoReference(data) {
    const validated = validateVideoReference(data);
    return {
      ...validated,
      verified: true,
      registeredAt: new Date().toISOString(),
    };
  }

  /**
   * Delete media asset by public ID with strict ownership verification
   */
  async deleteMedia(publicId, resourceType = "image", user) {
    if (!publicId || typeof publicId !== "string" || !publicId.trim()) {
      throw ApiError.badRequest("publicId is required");
    }

    const trimmedPublicId = publicId.trim();

    if (!user) {
      throw ApiError.unauthorized("Authentication required");
    }

    const asset = await Upload.findOne({ publicId: trimmedPublicId });

    if (asset) {
      // Check ownership or admin privilege
      const isOwner = asset.uploadedBy.toString() === user._id.toString();
      const isAdmin = user.role === USER_ROLES.ADMIN;

      if (!isOwner && !isAdmin) {
        throw ApiError.forbidden("You do not have permission to delete this asset");
      }

      const success = await cloudinaryService.deleteAsset(
        trimmedPublicId,
        resourceType || asset.resourceType
      );
      await Upload.findByIdAndDelete(asset._id);
      return { success, publicId: trimmedPublicId };
    }

    // Asset record not found in database: only Admin can delete orphan assets
    if (user.role === USER_ROLES.ADMIN) {
      const success = await cloudinaryService.deleteAsset(trimmedPublicId, resourceType);
      return { success, publicId: trimmedPublicId };
    }

    throw ApiError.forbidden(
      "Asset not found or you do not have permission to delete this asset"
    );
  }
}

module.exports = new UploadsService();
