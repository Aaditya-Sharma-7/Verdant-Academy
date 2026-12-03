const dns = require("dns");
const mongoose = require("mongoose");
const env = require("../config/env.config");
const dbConfig = require("../config/db.config");

let isConnecting = false;
let dnsConfigured = false;

/**
 * Configure DNS if opt-in DNS_SERVERS is explicitly defined in environment.
 * Default behavior: Keeps system DNS as default without global override.
 */
function applyOptInDns() {
  if (dnsConfigured) return;

  if (Array.isArray(env.DNS_SERVERS) && env.DNS_SERVERS.length > 0) {
    try {
      dns.setServers(env.DNS_SERVERS);
      dnsConfigured = true;
      console.log(`[DATABASE] Configured opt-in custom DNS resolvers: ${env.DNS_SERVERS.join(", ")}`);
    } catch (dnsErr) {
      console.warn(`[DATABASE WARNING] Failed to apply custom DNS servers: ${dnsErr.message}. Continuing with system DNS.`);
    }
  }
}

/**
 * Connect to MongoDB with safe connection logging
 */
async function connectDatabase(uri = env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (isConnecting) {
    return mongoose.connection;
  }

  // Apply custom DNS only if explicitly configured in environment
  applyOptInDns();

  isConnecting = true;

  try {
    // Setup event listeners once
    mongoose.connection.on("error", (err) => {
      console.error("[DATABASE] MongoDB connection error:", err.message);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("[DATABASE] MongoDB connection disconnected.");
    });

    mongoose.connection.on("reconnected", () => {
      console.log("[DATABASE] MongoDB reconnected successfully.");
    });

    await mongoose.connect(uri, dbConfig);
    isConnecting = false;

    console.log("[DATABASE] MongoDB connected successfully.");
    return mongoose.connection;
  } catch (error) {
    isConnecting = false;
    console.error("[DATABASE FATAL] Failed to connect to MongoDB:", error.message);

    if (error.code === "ECONNREFUSED" && error.syscall === "querySrv") {
      console.error(
        "[DATABASE HINT] MongoDB Atlas SRV query failed with system DNS. If your network/ISP blocks SRV records, you can opt-in to custom DNS by configuring DNS_SERVERS=8.8.8.8,1.1.1.1 in backend/.env"
      );
    }

    throw error;
  }
}

/**
 * Gracefully disconnect from MongoDB
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log("[DATABASE] MongoDB disconnected cleanly.");
  }
}

/**
 * Returns true if connection state is open (1)
 */
function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  isDatabaseConnected,
};
