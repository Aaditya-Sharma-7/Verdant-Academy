const ApiError = require("../utils/apiError");
const { authenticate } = require("./authenticate.middleware");

/**
 * Role-Based Authorization that returns 404 Not Found if unauthenticated or unauthorized.
 * Completely obscures privileged routes so unauthorized callers cannot detect their presence.
 */
function requireRoleOr404(...allowedRoles) {
  return (req, res, next) => {
    authenticate(req, res, (err) => {
      if (err || !req.user || (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role))) {
        return next(ApiError.notFound(`Route '${req.originalUrl}' not found.`));
      }
      next();
    });
  };
}

/**
 * Role-Based Authorization Middleware
 * Verifies that the authenticated user possesses one of the allowed roles.
 * Must be used in conjunction with and after `authenticate` middleware.
 *
 * @param {...string} allowedRoles Roles permitted to access the route
 * @returns {Function} Express middleware function
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        ApiError.unauthorized("Authentication required. Please log in.")
      );
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Access denied. Role '${req.user.role}' does not have permission to perform this action.`
        )
      );
    }

    next();
  };
}

/**
 * Resource Ownership or Admin Authorization Helper
 * Allows access if the authenticated user is an Admin OR owns the resource.
 *
 * @param {Function} getResourceOwnerIdFn (req) => Promise<string | ObjectId | null> | string | ObjectId | null
 * @returns {Function} Express middleware function
 */
function authorizeOwnerOrAdmin(getResourceOwnerIdFn) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return next(
          ApiError.unauthorized("Authentication required. Please log in.")
        );
      }

      // Admins always have access
      if (req.user.role === "admin") {
        return next();
      }

      const ownerId = await getResourceOwnerIdFn(req);

      if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
        return next(
          ApiError.forbidden(
            "Access denied. You do not own this resource."
          )
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = {
  authorize,
  authorizeOwnerOrAdmin,
  requireRoleOr404,
};

