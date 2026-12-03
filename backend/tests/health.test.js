const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");

describe("PHASE 1 Final Verification Suite", () => {
  it("Checkpoint 2: GET /api/v1/health returns expected success envelope", async () => {
    const res = await request(app).get("/api/v1/health");

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, "Verdant Academy API is operational");
    assert.equal(res.body.data.status, "healthy");
    assert.ok(typeof res.body.data.uptime === "string");
    assert.ok(typeof res.body.data.timestamp === "string");
    assert.equal(res.body.data.environment, "development");
    assert.equal(res.body.data.version, "1.0.0");
    assert.equal(res.body.data.service, "Verdant Academy REST API");
  });

  it("Checkpoint 3: CORS is configured for existing Next.js frontend (http://localhost:3000)", async () => {
    const res = await request(app)
      .options("/api/v1/health")
      .set("Origin", "http://localhost:3000")
      .set("Access-Control-Request-Method", "GET");

    assert.equal(res.status, 204);
    assert.equal(
      res.headers["access-control-allow-origin"],
      "http://localhost:3000"
    );
    assert.equal(res.headers["access-control-allow-credentials"], "true");
  });

  it("Checkpoint 4: Helmet security headers are present", async () => {
    const res = await request(app).get("/api/v1/health");

    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["cross-origin-resource-policy"], "cross-origin");
  });

  it("Checkpoint 5a: Centralized 404 handler returns standardized ApiError", async () => {
    const res = await request(app).get("/api/v1/non-existent-endpoint");

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.ok(res.body.message.includes("Route not found"));
  });

  it("Checkpoint 5b: Centralized error handling returns structured error envelope", async () => {
    // Test hitting a route that doesn't exist outside API prefix
    const res = await request(app).get("/completely-random-path");

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.ok(typeof res.body.message === "string");
  });
});
