const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const env = require("./config/env.config");
const routes = require("./routes");
const notFoundMiddleware = require("./middleware/notFound.middleware");
const errorHandlerMiddleware = require("./middleware/errorHandler.middleware");
const noSqlSanitizer = require("./middleware/sanitize.middleware");
const { apiRateLimiter } = require("./middleware/rateLimiter.middleware");

const app = express();

// Security HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS configuration for Next.js frontend
const allowedOrigins = env.FRONTEND_URL.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes("*")) {
        return callback(null, true);
      }
      return callback(
        new Error(`CORS policy does not allow access from origin: ${origin}`)
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

// Request body parsers with sensible size limits (10MB)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// NoSQL Injection protection: strip keys starting with '$' or containing '.'
app.use(noSqlSanitizer);

// Cookie parser for secure session cookies
app.use(cookieParser(env.SESSION_SECRET));

// HTTP Request logging
if (env.isDevelopment) {
  app.use(morgan("dev"));
}

// Mount centralized versioned API routes with API rate limiter
app.use(env.API_PREFIX, apiRateLimiter, routes);

// Centralized 404 handler for undefined routes
app.use(notFoundMiddleware);

// Centralized error handler
app.use(errorHandlerMiddleware);

module.exports = app;
