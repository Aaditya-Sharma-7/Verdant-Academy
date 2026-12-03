const env = require("../config/env.config");

function errorHandlerMiddleware(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";
  let errors = err.errors || [];

  // Handle Mongoose CastError (invalid ObjectId)
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ID format: '${err.value}'`;
  }

  // Handle MongoDB Duplicate Key (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    message = `A resource with this ${field} already exists.`;
  }

  // Handle Mongoose Schema Validation Error
  if (err.name === "ValidationError" && err.errors) {
    statusCode = 400;
    message = "Validation failed.";
    errors = Object.values(err.errors).map((e) => e.message);
  }

  // Log server errors safely without leaking sensitive payload data
  if (statusCode >= 500) {
    console.error(`[SERVER ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }

  // Mask unexpected internal messages in production
  const isProd = env.isProduction || process.env.NODE_ENV === "production";
  if (isProd && statusCode >= 500) {
    message = "An unexpected internal server error occurred. Please try again later.";
  }

  const responsePayload = {
    success: false,
    message,
  };

  if (errors && errors.length > 0) {
    responsePayload.errors = errors;
  }

  // Include stack trace ONLY in development mode
  const isDev = (env.isDevelopment || process.env.NODE_ENV === "development") && !isProd;
  if (isDev && err.stack) {
    responsePayload.stack = err.stack;
  }

  return res.status(statusCode).json(responsePayload);
}

module.exports = errorHandlerMiddleware;
