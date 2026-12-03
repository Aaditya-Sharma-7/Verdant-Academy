const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");

describe("Phase 2 - Admin Seeding and Idempotency Tests", () => {
  after(async () => {
    await disconnectDatabase();
  });
  it("seedAdmin creates the admin user or verifies existing admin account", async () => {
    await connectDatabase();

    const targetEmail = (env.ADMIN_EMAIL || "admin@verdantacademy.com").toLowerCase().trim();

    // Run seedAdmin function
    await seedAdmin();

    // Verify admin exists in MongoDB
    await connectDatabase();
    const adminInDb = await User.findOne({ email: targetEmail }).select("+password");

    assert.ok(adminInDb, "Admin user should exist in the database");
    assert.equal(adminInDb.role, "admin");
    assert.equal(adminInDb.status, "active");
    assert.ok(adminInDb.password.startsWith("$2"), "Password must be securely hashed with bcrypt");

    // Verify candidate password matches
    const isPasswordMatch = await adminInDb.comparePassword(env.ADMIN_PASSWORD);
    assert.equal(isPasswordMatch, true, "Stored password hash must match configured ADMIN_PASSWORD");

    // Record original password hash
    const originalHash = adminInDb.password;

    // Run seedAdmin a second time to verify idempotency
    await seedAdmin();

    await connectDatabase();
    const count = await User.countDocuments({ email: targetEmail });
    assert.equal(count, 1, "Exactly one admin user must exist (no duplicate accounts created)");

    const recheckAdmin = await User.findOne({ email: targetEmail }).select("+password");
    assert.equal(recheckAdmin.password, originalHash, "Admin password hash must NOT be reset or modified on rerun");

    await disconnectDatabase();
  });
});

