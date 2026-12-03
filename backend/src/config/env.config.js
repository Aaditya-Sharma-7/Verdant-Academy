const path = require("path");
const dotenv = require("dotenv");

// Load .env file from backend root
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const requiredEnvVars = ["PORT", "API_PREFIX", "FRONTEND_URL", "MONGODB_URI"];

function validateEnv() {
  const missing = [];
  for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }

  if (missing.length > 0) {
    console.error(
      `[FATAL] Missing required environment variables: ${missing.join(", ")}`
    );
    console.error(
      "Please configure these variables in backend/.env before starting the server."
    );
    process.exit(1);
  }
}

validateEnv();

function resolveMongoUri() {
  const isTestRunner =
    process.env.NODE_ENV === "test" ||
    process.execArgv.includes("--test") ||
    process.argv.some((arg) => arg.endsWith(".test.js"));

  if (!isTestRunner) {
    return process.env.MONGODB_URI;
  }

  if (process.env.MONGODB_TEST_URI) {
    return process.env.MONGODB_TEST_URI;
  }

  try {
    const parsed = new URL(process.env.MONGODB_URI);
    const currentDb = parsed.pathname.replace(/^\//, "");
    const testDb = currentDb ? `${currentDb}_test` : "verdant_academy_test";
    parsed.pathname = `/${testDb}`;
    return parsed.toString();
  } catch {
    return process.env.MONGODB_URI;
  }
}

const env = Object.freeze({
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseInt(process.env.PORT, 10) || 5000,
  API_PREFIX: process.env.API_PREFIX || "/api/v1",
  FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",
  MONGODB_URI: resolveMongoUri(),
  ADMIN_NAME: process.env.ADMIN_NAME || "Platform Administrator",
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "admin@verdantacademy.com",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  SESSION_SECRET: process.env.SESSION_SECRET || "dev_secret_verdant_academy_session_2026_secure",
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME || "verdant_session",
  SESSION_TTL_DAYS: parseInt(process.env.SESSION_TTL_DAYS, 10) || 7,
  DNS_SERVERS: process.env.DNS_SERVERS
    ? process.env.DNS_SERVERS.split(",").map((s) => s.trim()).filter(Boolean)
    : null,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
  // Resend Email Integration
  RESEND_API_KEY: process.env.RESEND_API_KEY || "",
  EMAIL_FROM: process.env.EMAIL_FROM || "Verdant Academy <onboarding@resend.dev>",
  EMAIL_SUPPORT: process.env.EMAIL_SUPPORT || "support@verdantacademy.com",
  EMAIL_NOTIFICATION_ENABLED:
    process.env.EMAIL_NOTIFICATION_ENABLED !== undefined
      ? process.env.EMAIL_NOTIFICATION_ENABLED === "true" || process.env.EMAIL_NOTIFICATION_ENABLED === "1"
      : true,
  PAYMENT_WEBHOOK_SECRET: process.env.PAYMENT_WEBHOOK_SECRET || "dev_webhook_secret_verdant_commerce_2026_secure",
  PAYMENT_DEFAULT_PROVIDER: process.env.PAYMENT_DEFAULT_PROVIDER || "simulated",
  isProduction: process.env.NODE_ENV === "production",
  isDevelopment: process.env.NODE_ENV === "development",
});

module.exports = env;
