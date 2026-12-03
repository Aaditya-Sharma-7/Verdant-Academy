const http = require("http");
const env = require("./src/config/env.config");
const app = require("./src/app");
const { connectDatabase, disconnectDatabase } = require("./src/database/database");

const server = http.createServer(app);
server.requestTimeout = 15 * 60 * 1000; // Allow up to 15 minutes for 1GB video uploads

async function startServer() {
  try {
    // Connect to MongoDB before accepting incoming requests
    await connectDatabase();

    server.listen(env.PORT, () => {
      console.log("==================================================");
      console.log("   Verdant Academy REST API Server Started");
      console.log("==================================================");
      console.log(` * Environment:  ${env.NODE_ENV}`);
      console.log(` * Port:         ${env.PORT}`);
      console.log(` * API Prefix:   ${env.API_PREFIX}`);
      console.log(` * Health Check: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
      console.log(` * Frontend URL: ${env.FRONTEND_URL}`);
      console.log("==================================================");
    });
  } catch (error) {
    console.error("[FATAL] Could not start server due to database failure:", error.message);
    process.exit(1);
  }
}

// Graceful shutdown handling
let isShuttingDown = false;
async function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n[SHUTDOWN] Received ${signal}. Closing HTTP server gracefully...`);
  server.close(async () => {
    console.log("[SHUTDOWN] HTTP server closed cleanly.");
    try {
      await disconnectDatabase();
    } catch (err) {
      console.error("[SHUTDOWN] Error disconnecting database:", err.message);
    }
    process.exit(0);
  });

  // Force close after 10s if connections remain open
  setTimeout(() => {
    console.error("[SHUTDOWN] Forcefully shutting down due to timeout.");
    process.exit(1);
  }, 10000);
}

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`[CRITICAL] Port ${env.PORT} is already in use (EADDRINUSE). Freeing port...`);
    try {
      if (process.platform === "win32") {
        const { execSync } = require("child_process");
        execSync(
          `powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort ${env.PORT} -ErrorAction SilentlyContinue | ForEach-Object { if ($_.OwningProcess -ne $PID) { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }"`
        );
      }
    } catch (_) {}
  } else {
    console.error("[CRITICAL] Server error:", error);
  }
  process.exit(1);
});

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.once("SIGUSR2", () => gracefulShutdown("SIGUSR2"));

process.on("unhandledRejection", (reason, promise) => {
  console.error("[CRITICAL] Unhandled Rejection at:", promise, "reason:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[CRITICAL] Uncaught Exception thrown:", error);
  process.exit(1);
});

if (require.main === module) {
  startServer();
}

// Clean start trigger
module.exports = { server, startServer };
