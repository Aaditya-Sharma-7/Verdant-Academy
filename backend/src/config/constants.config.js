/**
 * Application Constants
 */
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
};

const USER_ROLES = {
  ADMIN: "admin",
  INSTRUCTOR: "instructor",
  STUDENT: "student",
};

const ACCOUNT_STATUS = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
  DEACTIVATED: "deactivated",
};

const CATEGORY_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
};

const COURSE_STATUS = {
  DRAFT: "draft",
  PENDING_APPROVAL: "pending_approval",
  PUBLISHED: "published",
  REJECTED: "rejected",
  EXPIRED: "expired",
};

const COURSE_LEVEL = {
  BEGINNER: "beginner",
  INTERMEDIATE: "intermediate",
  ADVANCED: "advanced",
  ALL_LEVELS: "all_levels",
};

const LESSON_TYPE = {
  VIDEO: "video",
  ARTICLE: "article",
  QUIZ: "quiz",
  RESOURCE: "resource",
};

const VIDEO_PROVIDER = {
  CLOUDINARY: "cloudinary",
  YOUTUBE: "youtube",
  VIMEO: "vimeo",
  CUSTOM: "custom",
  NONE: "none",
};

const UPLOAD_LIMITS = {
  IMAGE_MAX_SIZE: 5 * 1024 * 1024, // 5 MB
  RESOURCE_MAX_SIZE: 10 * 1024 * 1024, // 10 MB
  VIDEO_MAX_SIZE: 1024 * 1024 * 1024, // 1 GB
  ALLOWED_IMAGE_MIMES: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ],
  ALLOWED_RESOURCE_MIMES: [
    "application/pdf",
    "text/plain",
    "image/jpeg",
    "image/png",
    "image/webp",
  ],
  ALLOWED_VIDEO_MIMES: [
    "video/mp4",
    "video/webm",
    "video/quicktime",
  ],
  ALLOWED_IMAGE_EXTS: [".jpg", ".jpeg", ".png", ".webp", ".gif"],
  ALLOWED_RESOURCE_EXTS: [".pdf", ".txt", ".jpg", ".jpeg", ".png", ".webp"],
  ALLOWED_VIDEO_EXTS: [".mp4", ".webm", ".mov"],
};

const ORDER_STATUS = {
  PROCESSING: "processing",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
};

const PAYMENT_STATUS = {
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
};

const PAYMENT_PROVIDER = {
  SIMULATED: "simulated",
  RAZORPAY: "razorpay",
  STRIPE: "stripe",
};

const PAYMENT_METHOD = {
  CARD: "card",
  UPI: "upi",
  NETBANKING: "netbanking",
  WALLET: "wallet",
  PROVIDER_CHECKOUT: "provider_checkout",
};

module.exports = {
  HTTP_STATUS,
  USER_ROLES,
  ACCOUNT_STATUS,
  CATEGORY_STATUS,
  COURSE_STATUS,
  COURSE_LEVEL,
  LESSON_TYPE,
  VIDEO_PROVIDER,
  UPLOAD_LIMITS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PAYMENT_PROVIDER,
  PAYMENT_METHOD,
};
