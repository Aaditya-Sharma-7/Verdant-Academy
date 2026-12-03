const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const User = require("../src/models/User.model");

describe("Phase 2 - User Model Validation and Redaction Tests", () => {
  it("Validates required fields (name, email, password)", async () => {
    const invalidUser = new User({});
    await assert.rejects(
      async () => {
        await invalidUser.validate();
      },
      (err) => {
        assert.ok(err.errors.name, "Name must be required");
        assert.ok(err.errors.email, "Email must be required");
        assert.ok(err.errors.password, "Password must be required");
        return true;
      }
    );
  });

  it("Rejects invalid email format and normalizes valid email to lowercase", async () => {
    const invalidEmailUser = new User({
      name: "Test User",
      email: "invalid-email-format",
      password: "ValidPassword123",
    });
    await assert.rejects(
      async () => {
        await invalidEmailUser.validate();
      },
      (err) => {
        assert.ok(err.errors.email, "Invalid email format must trigger validation error");
        return true;
      }
    );

    const validEmailUser = new User({
      name: "Test User",
      email: "Test.User@EXAMPLE.com ",
      password: "ValidPassword123",
    });
    assert.equal(validEmailUser.email, "test.user@example.com", "Email must be trimmed and lowercased");
  });

  it("Restricts role to approved values: admin, instructor, student", async () => {
    const invalidRoleUser = new User({
      name: "Role Hacker",
      email: "hacker@example.com",
      password: "ValidPassword123",
      role: "super_superuser",
    });
    await assert.rejects(
      async () => {
        await invalidRoleUser.validate();
      },
      (err) => {
        assert.ok(err.errors.role, "Unauthorized role must trigger validation error");
        return true;
      }
    );

    for (const validRole of ["admin", "instructor", "student"]) {
      const validUser = new User({
        name: "Legit User",
        email: `${validRole}@example.com`,
        password: "ValidPassword123",
        role: validRole,
      });
      await validUser.validate();
      assert.equal(validUser.role, validRole, `Role ${validRole} should be accepted`);
    }
  });

  it("Restricts status to approved values: active, suspended, deactivated", async () => {
    const invalidStatusUser = new User({
      name: "Status Hacker",
      email: "status@example.com",
      password: "ValidPassword123",
      status: "banned_forever",
    });
    await assert.rejects(
      async () => {
        await invalidStatusUser.validate();
      },
      (err) => {
        assert.ok(err.errors.status, "Unauthorized status must trigger validation error");
        return true;
      }
    );

    for (const validStatus of ["active", "suspended", "deactivated"]) {
      const validUser = new User({
        name: "Legit User",
        email: `status-${validStatus}@example.com`,
        password: "ValidPassword123",
        status: validStatus,
      });
      await validUser.validate();
      assert.equal(validUser.status, validStatus, `Status ${validStatus} should be accepted`);
    }
  });

  it("toJSON() never exposes password or __v field", async () => {
    const user = new User({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "SuperSecretPassword123",
      role: "student",
      status: "active",
    });

    const jsonOutput = user.toJSON();

    assert.equal(jsonOutput.name, "Jane Doe");
    assert.equal(jsonOutput.email, "jane@example.com");
    assert.equal(jsonOutput.password, undefined, "toJSON must strip password completely");
    assert.equal(jsonOutput.__v, undefined, "toJSON must strip __v");
  });
});
