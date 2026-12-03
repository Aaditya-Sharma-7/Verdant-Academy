/**
 * NoSQL Injection Sanitization Middleware
 * Recursively strips keys starting with '$' or containing '.' from request body, query, and params.
 */

function sanitizeInput(target) {
  if (!target || typeof target !== "object") return;

  if (Array.isArray(target)) {
    for (let i = 0; i < target.length; i++) {
      if (typeof target[i] === "object" && target[i] !== null) {
        sanitizeInput(target[i]);
      }
    }
    return;
  }

  for (const key of Object.keys(target)) {
    if (key.startsWith("$") || key.includes(".")) {
      delete target[key];
    } else if (typeof target[key] === "object" && target[key] !== null) {
      sanitizeInput(target[key]);
    }
  }
}

function noSqlSanitizer(req, res, next) {
  if (req.body) sanitizeInput(req.body);
  if (req.query) sanitizeInput(req.query);
  if (req.params) sanitizeInput(req.params);
  next();
}

noSqlSanitizer.sanitizeInput = sanitizeInput;
noSqlSanitizer.sanitizeNoSql = sanitizeInput;

module.exports = noSqlSanitizer;
module.exports.noSqlSanitizer = noSqlSanitizer;
module.exports.sanitizeInput = sanitizeInput;
module.exports.sanitizeNoSql = sanitizeInput;
