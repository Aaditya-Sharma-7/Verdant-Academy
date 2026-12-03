/**
 * Express Async Handler Wrapper
 * Catches asynchronous errors and forwards them to next(err)
 */
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;

