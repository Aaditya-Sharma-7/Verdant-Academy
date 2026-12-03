const Session = require("../models/Session.model");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const { hashToken } = require("../utils/token");
const env = require("../config/env.config");
const { ACCOUNT_STATUS } = require("../config/constants.config");

/**
 * Authentication Middleware
 * Validates session token from HttpOnly cookie (or Bearer Authorization header),
 * checks session validity in MongoDB, verifies account status, and populates req.user.
 */
async function authenticate(req, res, next) {
  try {
    let token = null;

    // 1. Try reading token from cookie (signed or unsigned)
    if (req.cookies && req.cookies[env.SESSION_COOKIE_NAME]) {
      token = req.cookies[env.SESSION_COOKIE_NAME];
    } else if (req.signedCookies && req.signedCookies[env.SESSION_COOKIE_NAME]) {
      token = req.signedCookies[env.SESSION_COOKIE_NAME];
    }

    // 2. Fallback to Authorization Bearer header
    if (!token && req.headers.authorization) {
      const parts = req.headers.authorization.split(" ");
      if (parts.length === 2 && parts[0] === "Bearer") {
        token = parts[1];
      }
    }

    if (!token) {
      return next(ApiError.unauthorized("Authentication required. Please log in."));
    }

    // 3. Compute SHA-256 hash of the incoming opaque token
    const tokenHash = hashToken(token);

    // 4. Locate active session in MongoDB
    const session = await Session.findOne({
      sessionTokenHash: tokenHash,
      isValid: true,
    });

    if (!session || !session.isActive()) {
      // Clear cookie if session is invalid or expired
      res.clearCookie(env.SESSION_COOKIE_NAME, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: env.isProduction,
      });
      return next(
        ApiError.unauthorized("Session expired or invalid. Please log in again.")
      );
    }

    // 5. Retrieve user associated with session
    const user = await User.findById(session.userId);

    if (!user) {
      return next(ApiError.unauthorized("User account no longer exists."));
    }

    // 6. Strict account status enforcement
    if (user.status === ACCOUNT_STATUS.SUSPENDED) {
      return next(
        ApiError.forbidden(
          "Your account has been suspended. Please contact support."
        )
      );
    }

    if (user.status === ACCOUNT_STATUS.DEACTIVATED) {
      return next(
        ApiError.forbidden(
          "Your account has been deactivated. Please contact support."
        )
      );
    }

    if (user.status !== ACCOUNT_STATUS.ACTIVE) {
      return next(
        ApiError.forbidden(
          "Your account is inactive. Please contact support."
        )
      );
    }

    // Attach validated user and session to request
    req.user = user;
    req.session = session;

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Optional Authentication Middleware
 * Attaches user to req.user if a valid session exists, but does not reject unauthenticated calls.
 */
async function optionalAuthenticate(req, res, next) {
  try {
    let token = null;

    if (req.cookies && req.cookies[env.SESSION_COOKIE_NAME]) {
      token = req.cookies[env.SESSION_COOKIE_NAME];
    } else if (req.signedCookies && req.signedCookies[env.SESSION_COOKIE_NAME]) {
      token = req.signedCookies[env.SESSION_COOKIE_NAME];
    } else if (req.headers.authorization) {
      const parts = req.headers.authorization.split(" ");
      if (parts.length === 2 && parts[0] === "Bearer") {
        token = parts[1];
      }
    }

    if (!token) {
      return next();
    }

    const tokenHash = hashToken(token);
    const session = await Session.findOne({
      sessionTokenHash: tokenHash,
      isValid: true,
    });

    if (session && session.isActive()) {
      const user = await User.findById(session.userId);
      if (user && user.status === ACCOUNT_STATUS.ACTIVE) {
        req.user = user;
        req.session = session;
      }
    }

    next();
  } catch {
    next();
  }
}

authenticate.authenticate = authenticate;
authenticate.optionalAuthenticate = optionalAuthenticate;

module.exports = authenticate;

