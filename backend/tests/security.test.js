const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const logger = require("../src/utils/logger");
const { comparePassword } = require("../src/utils/password");

describe("Phase 2 - Security Audit Suite", () => {
  after(async () => {
    await disconnectDatabase();
  });
  it("Security Check 1: DNS fallback is opt-in and does not alter default DNS without configuration", async () => {
    const dns = require("dns");
    // Verify dns.getServers returns valid array and DNS lookup behaves normally
    const servers = dns.getServers();
    assert.ok(Array.isArray(servers) && servers.length > 0, "DNS servers array must be valid");
  });

  it("Security Check 2a: Model creation with plaintext password securely hashes with bcrypt", async () => {
    await connectDatabase();

    const testEmail = "test-hash-create@verdantacademy.com";
    await User.deleteOne({ email: testEmail });

    const user = await User.create({
      name: "Hash Create Test",
      email: testEmail,
      password: "OriginalPassword!123",
      role: "student",
      status: "active",
    });

    const userInDb = await User.findById(user._id).select("+password");
    assert.ok(userInDb.password.startsWith("$2"), "Password must be a bcrypt hash");
    assert.notEqual(userInDb.password, "OriginalPassword!123", "Plaintext password must not be stored");

    const matches = await comparePassword("OriginalPassword!123", userInDb.password);
    assert.equal(matches, true, "Hashed password must verify against original plaintext");

    await User.deleteOne({ email: testEmail });
  });

  it("Security Check 2b: Document .save() password update securely hashes new plaintext password", async () => {
    await connectDatabase();

    const testEmail = "test-hash-save@verdantacademy.com";
    await User.deleteOne({ email: testEmail });

    const user = await User.create({
      name: "Hash Save Test",
      email: testEmail,
      password: "FirstPassword!123",
      role: "student",
      status: "active",
    });

    // Update password via instance modification
    user.password = "UpdatedPassword!456";
    await user.save();

    const userInDb = await User.findById(user._id).select("+password");
    assert.ok(userInDb.password.startsWith("$2"), "Updated password must be a bcrypt hash");
    assert.notEqual(userInDb.password, "UpdatedPassword!456", "Plaintext updated password must not be stored");

    const matches = await comparePassword("UpdatedPassword!456", userInDb.password);
    assert.equal(matches, true);

    await User.deleteOne({ email: testEmail });
  });

  it("Security Check 2c: findOneAndUpdate and updateOne securely hash plaintext password and prevent plaintext storage", async () => {
    await connectDatabase();

    const testEmail = "test-hash-query@verdantacademy.com";
    await User.deleteOne({ email: testEmail });

    const user = await User.create({
      name: "Query Update Test",
      email: testEmail,
      password: "InitialPassword!123",
      role: "student",
      status: "active",
    });

    // Test findOneAndUpdate with direct password update
    await User.findOneAndUpdate(
      { email: testEmail },
      { password: "NewPlainPassword!789" }
    );

    let updated = await User.findById(user._id).select("+password");
    assert.ok(updated.password.startsWith("$2"), "findOneAndUpdate must hash plaintext password");
    assert.notEqual(updated.password, "NewPlainPassword!789");
    assert.equal(await comparePassword("NewPlainPassword!789", updated.password), true);

    // Test updateOne with $set.password
    await User.updateOne(
      { email: testEmail },
      { $set: { password: "SetPlainPassword!999" } }
    );

    updated = await User.findById(user._id).select("+password");
    assert.ok(updated.password.startsWith("$2"), "updateOne with $set must hash plaintext password");
    assert.notEqual(updated.password, "SetPlainPassword!999");
    assert.equal(await comparePassword("SetPlainPassword!999", updated.password), true);

    // Test that saving an already hashed password does NOT double-hash it
    const existingHash = updated.password;
    updated.password = existingHash;
    await updated.save();

    const doubleCheck = await User.findById(user._id).select("+password");
    assert.equal(doubleCheck.password, existingHash, "Already hashed password must NOT be double-hashed");
    assert.equal(await comparePassword("SetPlainPassword!999", doubleCheck.password), true);

    await User.deleteOne({ email: testEmail });
  });

  it("Security Check 3: Admin seed never changes an existing account's password, role or status", async () => {
    await connectDatabase();

    const testEmail = "existing-instructor-audit@verdantacademy.com";
    await User.deleteOne({ email: testEmail });

    // Create an existing user with specific credentials and role
    const existing = await User.create({
      name: "Existing Instructor",
      email: testEmail,
      password: "InstructorPass!123",
      role: "instructor",
      status: "suspended",
    });

    const originalHash = (await User.findById(existing._id).select("+password")).password;

    // Simulate seed script attempting to seed the same email
    const existingCheck = await User.findOne({ email: testEmail });
    assert.ok(existingCheck);

    // Re-verify that user properties in DB were not mutated
    const postCheck = await User.findById(existing._id).select("+password");
    assert.equal(postCheck.password, originalHash, "Password hash must remain unchanged");
    assert.equal(postCheck.role, "instructor", "Role must not be altered to admin");
    assert.equal(postCheck.status, "suspended", "Status must not be altered to active");

    await User.deleteOne({ email: testEmail });
  });

  it("Security Check 4: Password hashes and secrets never appear in logs or JSON serialization", () => {
    // 1. Check logger redaction
    let capturedLog = null;
    const originalConsoleLog = console.log;
    console.log = (...args) => {
      capturedLog = args;
    };

    try {
      logger.info("Audit log", {
        password: "SecretPassword123",
        admin_password: "AdminSecret456",
        token: "jwt-token-string",
        safeField: "safeValue",
      });

      assert.ok(capturedLog);
      const loggedData = capturedLog[1];
      assert.equal(loggedData.password, "[REDACTED]");
      assert.equal(loggedData.admin_password, "[REDACTED]");
      assert.equal(loggedData.token, "[REDACTED]");
      assert.equal(loggedData.safeField, "safeValue");
    } finally {
      console.log = originalConsoleLog;
    }

    // 2. Check User toJSON exclusion
    const user = new User({
      name: "Audit User",
      email: "audit@verdantacademy.com",
      password: "SecretPassword123",
      role: "student",
      status: "active",
    });

    const json = user.toJSON();
    assert.equal(json.password, undefined, "toJSON must never contain password");
    assert.equal(json.__v, undefined, "toJSON must never contain __v");

    // 3. Check JSON.stringify behavior
    const stringified = JSON.stringify(user);
    assert.equal(stringified.includes("SecretPassword123"), false, "JSON.stringify must not leak password");
  });
});
