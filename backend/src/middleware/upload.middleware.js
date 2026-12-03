const multer = require("multer");
const path = require("path");
const os = require("os");
const ApiError = require("../utils/apiError");
const { UPLOAD_LIMITS } = require("../config/constants.config");

// Store small files (images/resources) in memory buffer for magic-byte inspection
const storage = multer.memoryStorage();

// Store large video files on temp disk to avoid buffering up to 1GB in RAM
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, os.tmpdir()),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".mp4";
    cb(null, `verdant_vid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});

/**
 * Inspect magic bytes of buffer to verify real file type
 * @param {Buffer} buffer - File buffer
 * @returns {string|null} Detected MIME type or null
 */
function detectMagicType(buffer) {
  if (!buffer || buffer.length < 4) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }

  // GIF: 47 49 46 38
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return "image/gif";
  }

  // WEBP: 52 49 46 46 (RIFF) ... 57 45 42 50 (WEBP)
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  // PDF: 25 50 44 46 (%PDF)
  if (buffer.toString("ascii", 0, 4) === "%PDF") {
    return "application/pdf";
  }

  // SVG: text check across preamble
  const snippet = buffer
    .toString("utf8", 0, Math.min(buffer.length, 2048))
    .trim()
    .toLowerCase();
  if (
    snippet.includes("<svg") ||
    (snippet.includes("<?xml") && snippet.includes("<svg"))
  ) {
    return "image/svg+xml";
  }

  return null;
}

/**
 * Multer file filter for Images
 */
const imageFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!UPLOAD_LIMITS.ALLOWED_IMAGE_EXTS.includes(ext)) {
    return cb(
      ApiError.badRequest(
        `Invalid file extension "${ext}". Allowed image extensions: ${UPLOAD_LIMITS.ALLOWED_IMAGE_EXTS.join(
          ", "
        )}`
      ),
      false
    );
  }

  if (!UPLOAD_LIMITS.ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
    return cb(
      ApiError.badRequest(
        `Invalid image MIME type "${file.mimetype}". Allowed types: ${UPLOAD_LIMITS.ALLOWED_IMAGE_MIMES.join(
          ", "
        )}`
      ),
      false
    );
  }

  cb(null, true);
};

/**
 * Multer file filter for Resources (PDF, Documents, Images)
 */
const resourceFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!UPLOAD_LIMITS.ALLOWED_RESOURCE_EXTS.includes(ext)) {
    return cb(
      ApiError.badRequest(
        `Invalid file extension "${ext}". Allowed resource extensions: ${UPLOAD_LIMITS.ALLOWED_RESOURCE_EXTS.join(
          ", "
        )}`
      ),
      false
    );
  }

  cb(null, true);
};

const imageUploader = multer({
  storage,
  limits: { fileSize: UPLOAD_LIMITS.IMAGE_MAX_SIZE },
  fileFilter: imageFileFilter,
});

const resourceUploader = multer({
  storage,
  limits: { fileSize: UPLOAD_LIMITS.RESOURCE_MAX_SIZE },
  fileFilter: resourceFileFilter,
});

/**
 * Middleware wrapper for single image upload with error handling and magic byte validation
 * @param {string} fieldName - Form field name (default: "file")
 */
function uploadSingleImage(fieldName = "file") {
  const multerMiddleware = imageUploader.single(fieldName);

  return (req, res, next) => {
    multerMiddleware(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            ApiError.badRequest(
              `File exceeds size limit of ${
                UPLOAD_LIMITS.IMAGE_MAX_SIZE / (1024 * 1024)
              }MB`
            )
          );
        }
        return next(err);
      }

      if (!req.file) {
        return next(ApiError.badRequest(`Please provide a file in "${fieldName}"`));
      }

      // Secondary magic byte validation to prevent MIME spoofing
      const detectedMime = detectMagicType(req.file.buffer);
      if (!detectedMime || !UPLOAD_LIMITS.ALLOWED_IMAGE_MIMES.includes(detectedMime)) {
        return next(
          ApiError.badRequest(
            "File content does not match allowed image format. Magic byte check failed."
          )
        );
      }

      req.file.verifiedMime = detectedMime;
      next();
    });
  };
}

/**
 * Middleware wrapper for resource upload (PDF, document) with magic byte validation
 * @param {string} fieldName - Form field name (default: "file")
 */
function uploadSingleResource(fieldName = "file") {
  const multerMiddleware = resourceUploader.single(fieldName);

  return (req, res, next) => {
    multerMiddleware(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            ApiError.badRequest(
              `Resource file exceeds size limit of ${
                UPLOAD_LIMITS.RESOURCE_MAX_SIZE / (1024 * 1024)
              }MB`
            )
          );
        }
        return next(err);
      }

      if (!req.file) {
        return next(ApiError.badRequest(`Please provide a file in "${fieldName}"`));
      }

      const detectedMime = detectMagicType(req.file.buffer);
      // If detected, verify it matches allowed resource types
      if (detectedMime && !UPLOAD_LIMITS.ALLOWED_RESOURCE_MIMES.includes(detectedMime)) {
        return next(
          ApiError.badRequest("Resource file content verification failed.")
        );
      }

      req.file.verifiedMime = detectedMime || req.file.mimetype;
      next();
    });
  };
}

const videoFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!UPLOAD_LIMITS.ALLOWED_VIDEO_EXTS.includes(ext)) {
    return cb(
      ApiError.badRequest(
        `Invalid video extension "${ext}". Allowed extensions: ${UPLOAD_LIMITS.ALLOWED_VIDEO_EXTS.join(", ")}`
      ),
      false
    );
  }
  if (!UPLOAD_LIMITS.ALLOWED_VIDEO_MIMES.includes(file.mimetype)) {
    return cb(
      ApiError.badRequest(
        `Invalid video MIME type "${file.mimetype}". Allowed types: ${UPLOAD_LIMITS.ALLOWED_VIDEO_MIMES.join(", ")}`
      ),
      false
    );
  }
  cb(null, true);
};

const videoUploader = multer({
  storage: videoStorage,
  limits: {
    fileSize: UPLOAD_LIMITS.VIDEO_MAX_SIZE,
    files: 1,
  },
  fileFilter: videoFileFilter,
});

function uploadSingleVideo(fieldName = "file") {
  const multerMiddleware = videoUploader.single(fieldName);

  return (req, res, next) => {
    multerMiddleware(req, res, (err) => {
      if (err) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            ApiError.badRequest(
              `Video file exceeds size limit of ${
                UPLOAD_LIMITS.VIDEO_MAX_SIZE / (1024 * 1024)
              }MB`
            )
          );
        }
        return next(err);
      }

      if (!req.file) {
        return next(ApiError.badRequest(`Please provide a video file in "${fieldName}"`));
      }

      req.file.verifiedMime = req.file.mimetype;
      next();
    });
  };
}

module.exports = {
  uploadSingleImage,
  uploadSingleResource,
  uploadSingleVideo,
  detectMagicType,
};
