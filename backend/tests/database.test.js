const { describe, it, after } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const {
  connectDatabase,
  disconnectDatabase,
  isDatabaseConnected,
} = require("../src/database/database");

describe("Phase 2 - MongoDB Connection and Lifecycle Tests", () => {
  after(async () => {
    await disconnectDatabase();
  });
  it("Connects successfully to MongoDB using environment URI", async () => {
    await connectDatabase();
    assert.equal(isDatabaseConnected(), true, "Database should be connected");
    assert.equal(mongoose.connection.readyState, 1);
  });

  it("Returns active connection if already connected (idempotent connect)", async () => {
    const conn = await connectDatabase();
    assert.ok(conn);
    assert.equal(isDatabaseConnected(), true);
  });

  it("Disconnects cleanly", async () => {
    await disconnectDatabase();
    assert.equal(isDatabaseConnected(), false, "Database should be disconnected");
  });

  it("Gracefully handles failed connection with invalid URI", async () => {
    await assert.rejects(
      async () => {
        // Pass an unreachable URI with a short timeout to trigger error
        await connectDatabase("mongodb://127.0.0.1:27018/invalid-test-db?serverSelectionTimeoutMS=1500");
      },
      (err) => {
        assert.ok(err instanceof Error);
        return true;
      }
    );
  });
});

