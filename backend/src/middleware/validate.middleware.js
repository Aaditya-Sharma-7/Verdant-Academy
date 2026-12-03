const ApiError = require("../utils/apiError");

/**
 * Request validation middleware
 * @param {Function} validatorFn Function that takes data and returns { isValid: boolean, message?: string, errors?: string[] }
 * @param {string} source 'body' | 'query' | 'params'
 */
function validate(validatorFn, source = "body") {
  return (req, res, next) => {
    const data = req[source] || {};
    const validationResult = validatorFn(data);

    if (!validationResult.isValid) {
      return next(
        new ApiError(
          400,
          validationResult.message || "Validation error",
          validationResult.errors || []
        )
      );
    }

    next();
  };
}

module.exports = validate;

