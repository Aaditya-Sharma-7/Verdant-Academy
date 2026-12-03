const SENSITIVE_KEYS = [
  "password",
  "admin_password",
  "token",
  "accesstoken",
  "refreshtoken",
  "session",
  "secret",
  "authorization",
  "cookie",
  "creditcard",
  "cvv",
];

function sanitize(data) {
  if (!data || typeof data !== "object") return data;

  if (Array.isArray(data)) {
    return data.map(sanitize);
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(data)) {
    if (SENSITIVE_KEYS.some((sensitive) => key.toLowerCase().includes(sensitive))) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof value === "object" && value !== null) {
      sanitized[key] = sanitize(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

const logger = {
  info: (message, meta) => {
    if (meta) {
      console.log(`[INFO] ${message}`, sanitize(meta));
    } else {
      console.log(`[INFO] ${message}`);
    }
  },
  warn: (message, meta) => {
    if (meta) {
      console.warn(`[WARN] ${message}`, sanitize(meta));
    } else {
      console.warn(`[WARN] ${message}`);
    }
  },
  error: (message, error) => {
    if (error && error.stack) {
      console.error(`[ERROR] ${message}:`, error.message);
    } else if (error) {
      console.error(`[ERROR] ${message}:`, sanitize(error));
    } else {
      console.error(`[ERROR] ${message}`);
    }
  },
  debug: (message, meta) => {
    if (process.env.NODE_ENV === "development") {
      if (meta) {
        console.debug(`[DEBUG] ${message}`, sanitize(meta));
      } else {
        console.debug(`[DEBUG] ${message}`);
      }
    }
  },
};

module.exports = logger;

