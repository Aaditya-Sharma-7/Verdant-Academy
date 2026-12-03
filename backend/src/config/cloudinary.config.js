const cloudinary = require("cloudinary").v2;
const env = require("./env.config");
const logger = require("../utils/logger");

const isConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME &&
  env.CLOUDINARY_API_KEY &&
  env.CLOUDINARY_API_SECRET
);

if (isConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  logger.info("[CLOUDINARY] Cloudinary initialized with live credentials.");
} else {
  logger.info(
    "[CLOUDINARY] Live Cloudinary credentials not detected; using secure local asset simulator."
  );
}

module.exports = {
  cloudinary,
  isConfigured,
};
