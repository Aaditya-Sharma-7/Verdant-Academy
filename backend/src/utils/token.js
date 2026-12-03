const crypto = require("crypto");

/**
 * Generates a cryptographically strong opaque random token (default 64 hex characters / 256 bits)
 * @param {number} bytes Number of random bytes
 * @returns {string} Hex-encoded random token
 */
function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}

/**
 * Computes a deterministic SHA-256 hash of a raw token for secure database storage
 * @param {string} token Plaintext raw token
 * @returns {string} SHA-256 hex digest
 */
function hashToken(token) {
  if (!token || typeof token !== "string") {
    throw new Error("Token to hash must be a non-empty string.");
  }
  return crypto.createHash("sha256").update(token).digest("hex");
}

module.exports = {
  generateOpaqueToken,
  hashToken,
};

