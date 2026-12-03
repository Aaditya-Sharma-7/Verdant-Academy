const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { hashPassword, comparePassword, SALT_ROUNDS } = require("../src/utils/password");

describe("Phase 2 - Password Hashing Utility Tests", () => {
  it("hashPassword generates a valid bcrypt hash with correct salt work factor", async () => {
    const plain = "VerdantSecurePass!2026";
    const hash = await hashPassword(plain);

    assert.ok(typeof hash === "string");
    assert.ok(hash.startsWith("$2"), "Hash should start with bcrypt identifier ($2a$ or $2b$)");
    assert.notEqual(plain, hash);
    assert.equal(SALT_ROUNDS, 12);
  });

  it("hashPassword rejects empty or short passwords (< 6 chars)", async () => {
    await assert.rejects(
      async () => {
        await hashPassword("");
      },
      { message: "Password must be a non-empty string." }
    );

    await assert.rejects(
      async () => {
        await hashPassword("12345");
      },
      { message: "Password must be at least 6 characters long." }
    );
  });

  it("comparePassword correctly verifies valid credentials and rejects wrong passwords", async () => {
    const plain = "CorrectPassword@123";
    const wrong = "WrongPassword@123";
    const hash = await hashPassword(plain);

    const isMatch = await comparePassword(plain, hash);
    assert.equal(isMatch, true, "Valid candidate password must match hash");

    const isWrongMatch = await comparePassword(wrong, hash);
    assert.equal(isWrongMatch, false, "Invalid candidate password must be rejected");

    const emptyMatch = await comparePassword("", hash);
    assert.equal(emptyMatch, false, "Empty password should return false without throwing");
  });
});

