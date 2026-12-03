const bcrypt = require("bcryptjs");

const SALT_ROUNDS = 12;

/**
 * Hashes a plaintext password securely using bcryptjs
 * @param {string} password Plaintext password
 * @param {number} saltRounds Salt work factor (default 12)
 * @returns {Promise<string>} Password hash
 */
async function hashPassword(password, saltRounds = SALT_ROUNDS) {
  if (!password || typeof password !== "string") {
    throw new Error("Password must be a non-empty string.");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters long.");
  }
  return bcrypt.hash(password, saltRounds);
}

/**
 * Compares plaintext password against an existing bcrypt hash
 * @param {string} candidatePassword Plaintext password
 * @param {string} hashedPassword Stored hash
 * @returns {Promise<boolean>}
 */
async function comparePassword(candidatePassword, hashedPassword) {
  if (!candidatePassword || !hashedPassword) {
    return false;
  }
  return bcrypt.compare(candidatePassword, hashedPassword);
}

module.exports = {
  hashPassword,
  comparePassword,
  SALT_ROUNDS,
};

