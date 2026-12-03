const { cloudinary, isConfigured } = require("../config/cloudinary.config");
const env = require("../config/env.config");
const logger = require("../utils/logger");
const ApiError = require("../utils/apiError");

/**
 * Cloudinary Media Storage Service
 * Handles secure asset uploads and deletion with automatic development simulation fallback.
 */
class CloudinaryService {
  /**
   * Upload an image buffer to Cloudinary
   * @param {Buffer} buffer - File buffer
   * @param {Object} options - Upload options (folder, public_id, transformation, etc.)
   * @returns {Promise<Object>} Upload result { url, secureUrl, publicId, format, width, height, bytes }
   */
  async uploadImage(buffer, options = {}) {
    if (!buffer || !Buffer.isBuffer(buffer)) {
      throw ApiError.badRequest("No image data provided for upload");
    }

    // In production, missing credentials must fail with a clear operational error
    const isProd = env.isProduction || process.env.NODE_ENV === "production";
    if (isProd && !isConfigured) {
      throw ApiError.internal(
        "Media storage service is not configured in production environment."
      );
    }

    const folder = options.folder || "verdant_academy/images";
    const filename = options.filename || `asset_${Date.now()}`;

    // If live credentials are not set, return simulated secure media reference (dev/test only)
    if (!isConfigured) {
      const publicId = `${folder}/${filename}`;
      const ext = options.format || "png";
      const secureUrl = `https://res.cloudinary.com/verdant-demo/image/upload/v${Date.now()}/${publicId}.${ext}`;
      return {
        url: secureUrl,
        secureUrl,
        publicId,
        format: ext,
        width: 1280,
        height: 720,
        bytes: buffer.length,
        resourceType: "image",
      };
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
          ...options,
        },
        (error, result) => {
          if (error) {
            logger.error(`[CLOUDINARY ERROR] Upload failed: ${error.message}`);
            return reject(
              ApiError.internal("Failed to upload image to media storage")
            );
          }
          resolve({
            url: result.url,
            secureUrl: result.secure_url,
            publicId: result.public_id,
            format: result.format,
            width: result.width,
            height: result.height,
            bytes: result.bytes,
            resourceType: result.resource_type,
          });
        }
      );

      uploadStream.end(buffer);
    });
  }

  /**
   * Upload a raw document/resource buffer (e.g. PDF, text) to Cloudinary
   * @param {Buffer} buffer - Document buffer
   * @param {Object} options - Upload options
   * @returns {Promise<Object>}
   */
  async uploadResource(buffer, options = {}) {
    if (!buffer || !Buffer.isBuffer(buffer)) {
      throw ApiError.badRequest("No document data provided for upload");
    }

    // In production, missing credentials must fail with a clear operational error
    const isProd = env.isProduction || process.env.NODE_ENV === "production";
    if (isProd && !isConfigured) {
      throw ApiError.internal(
        "Media storage service is not configured in production environment."
      );
    }

    const folder = options.folder || "verdant_academy/resources";
    const filename = options.filename || `doc_${Date.now()}`;

    if (!isConfigured) {
      const publicId = `${folder}/${filename}`;
      const secureUrl = `https://res.cloudinary.com/verdant-demo/raw/upload/v${Date.now()}/${publicId}`;
      return {
        url: secureUrl,
        secureUrl,
        publicId,
        format: options.format || "pdf",
        bytes: buffer.length,
        resourceType: "raw",
      };
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "raw",
          ...options,
        },
        (error, result) => {
          if (error) {
            logger.error(`[CLOUDINARY ERROR] Upload failed: ${error.message}`);
            return reject(
              ApiError.internal("Failed to upload resource to media storage")
            );
          }
          resolve({
            url: result.url,
            secureUrl: result.secure_url,
            publicId: result.public_id,
            format: result.format,
            bytes: result.bytes,
            resourceType: result.resource_type,
          });
        }
      );

      uploadStream.end(buffer);
    });
  }

  /**
   * Upload a recorded video (file path or buffer: mp4, webm, mov) to Cloudinary
   */
  async uploadVideo(input, options = {}) {
    const isFilePath = typeof input === "string" && input.length > 0;
    const isBuffer = Buffer.isBuffer(input);
    if (!isFilePath && !isBuffer) {
      throw ApiError.badRequest("No video data provided for upload");
    }

    const isProd = env.isProduction || process.env.NODE_ENV === "production";
    if (isProd && !isConfigured) {
      throw ApiError.internal(
        "Media storage service is not configured in production environment."
      );
    }

    const folder = options.folder || "verdant_academy/videos";
    const filename = options.filename || `vid_${Date.now()}`;

    if (!isConfigured) {
      const publicId = `${folder}/${filename}`;
      const ext = options.format || "mp4";
      const secureUrl = `https://res.cloudinary.com/verdant-demo/video/upload/v${Date.now()}/${publicId}.${ext}`;
      return {
        url: secureUrl,
        secureUrl,
        publicId,
        format: ext,
        bytes: isBuffer ? input.length : Number(options.bytes || 0),
        duration: 0,
        resourceType: "video",
      };
    }

    if (isFilePath) {
      return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_large(
          input,
          {
            folder,
            resource_type: "video",
            chunk_size: 20 * 1024 * 1024, // 20 MB chunks for large video uploads
            timeout: 900000,
            ...options,
          },
          (error, result) => {
            if (error) {
              logger.error(`[CLOUDINARY ERROR] Video upload failed: ${error.message}`);
              if (error.http_code && error.http_code >= 400 && error.http_code < 500) {
                return reject(ApiError.badRequest(error.message));
              }
              return reject(
                ApiError.internal("Failed to upload video to media storage")
              );
            }
            resolve({
              url: result.url,
              secureUrl: result.secure_url,
              publicId: result.public_id,
              format: result.format,
              bytes: result.bytes,
              duration: result.duration || 0,
              resourceType: result.resource_type,
            });
          }
        );
      });
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "video",
          timeout: 900000,
          ...options,
        },
        (error, result) => {
          if (error) {
            logger.error(`[CLOUDINARY ERROR] Video upload failed: ${error.message}`);
            if (error.http_code && error.http_code >= 400 && error.http_code < 500) {
              return reject(ApiError.badRequest(error.message));
            }
            return reject(
              ApiError.internal("Failed to upload video to media storage")
            );
          }
          resolve({
            url: result.url,
            secureUrl: result.secure_url,
            publicId: result.public_id,
            format: result.format,
            bytes: result.bytes,
            duration: result.duration || 0,
            resourceType: result.resource_type,
          });
        }
      );

      uploadStream.end(input);
    });
  }

  /**
   * Delete an asset from Cloudinary by public ID
   * @param {string} publicId - Public asset identifier
   * @param {string} resourceType - "image" | "raw" | "video"
   * @returns {Promise<boolean>}
   */
  async deleteAsset(publicId, resourceType = "image") {
    if (!publicId) return false;

    const isProd = env.isProduction || process.env.NODE_ENV === "production";
    if (isProd && !isConfigured) {
      throw ApiError.internal(
        "Media storage service is not configured in production environment."
      );
    }

    if (!isConfigured) {
      logger.info(`[CLOUDINARY SIMULATOR] Deleted simulated asset: ${publicId}`);
      return true;
    }

    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType,
      });
      return result.result === "ok";
    } catch (err) {
      logger.warn(
        `[CLOUDINARY WARN] Asset deletion failed for ${publicId}: ${err.message}`
      );
      return false;
    }
  }
}

module.exports = new CloudinaryService();
