const ApiError = require("../utils/apiError");

/**
 * Creates an in-memory sliding window rate limiter middleware
 * @param {object} options
 * @param {number} options.windowMs Time window in milliseconds (default: 15 mins)
 * @param {number} options.max Maximum requests allowed in window
 * @param {string} options.message Error message returned on 429
 */
function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 10,
  message = "Too many requests. Please try again later.",
} = {}) {
  const records = new Map();

  // Periodically clean up expired entries
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of records.entries()) {
      if (now > entry.resetTime) {
        records.delete(key);
      }
    }
  }, Math.max(windowMs, 60000));

  if (cleanupInterval.unref) {
    cleanupInterval.unref(); // Prevent interval from keeping test process active
  }

  return function rateLimiter(req, res, next) {
    if (process.env.NODE_ENV === "test" && req.headers["x-test-bypass-rate-limit"]) {
      return next();
    }

    const ip =
      req.ip ||
      req.headers["x-forwarded-for"] ||
      req.socket.remoteAddress ||
      "127.0.0.1";
    const key = `${req.baseUrl || ""}${req.path}:${ip}`;
    const now = Date.now();

    let entry = records.get(key);
    if (!entry || now > entry.resetTime) {
      entry = {
        count: 1,
        resetTime: now + windowMs,
      };
      records.set(key, entry);
    } else {
      entry.count += 1;
    }

    res.setHeader("X-RateLimit-Limit", max);
    res.setHeader("X-RateLimit-Remaining", Math.max(0, max - entry.count));
    res.setHeader("X-RateLimit-Reset", Math.ceil(entry.resetTime / 1000));

    if (entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.resetTime - now) / 1000));
      return next(new ApiError(429, message));
    }

    next();
  };
}

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 1000 : 25,
  message: "Too many authentication attempts. Please try again after 15 minutes.",
});

const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === "test" ? 10000 : 600,
  message: "Too many requests from this IP. Please try again later.",
});

module.exports = {
  createRateLimiter,
  authRateLimiter,
  apiRateLimiter,
};
