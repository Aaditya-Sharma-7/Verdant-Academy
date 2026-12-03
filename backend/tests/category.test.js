const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, CATEGORY_STATUS } = require("../src/config/constants.config");

describe("Phase 6 - Categories Module Suite", () => {
  let adminCookie = null;
  let studentCookie = null;
  let instructorCookie = null;
  let testCategoryId = null;
  const testCategorySlug = `phase6-test-cat-${Date.now()}`;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    // 1. Admin Login
    const adminLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
        expectedRole: USER_ROLES.ADMIN,
      });
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    // 2. Student Login
    const studentEmail = "cat.student@verdantacademy.com";
    await User.deleteOne({ email: studentEmail });
    const studentRegisterRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Cat Student",
        email: studentEmail,
        password: "StudentPass!2026",
      });
    studentCookie = studentRegisterRes.headers["set-cookie"][0];

    // 3. Instructor Login
    const instructorEmail = "cat.instructor@verdantacademy.com";
    await User.deleteOne({ email: instructorEmail });
    await User.create({
      name: "Cat Instructor",
      email: instructorEmail,
      password: "InstructorPass!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
    });
    const instructorLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: instructorEmail,
        password: "InstructorPass!2026",
        expectedRole: USER_ROLES.INSTRUCTOR,
      });
    instructorCookie = instructorLoginRes.headers["set-cookie"][0];
  });

  after(async () => {
    if (testCategoryId) {
      await Category.findByIdAndDelete(testCategoryId);
    }
    await Category.deleteMany({ slug: new RegExp("^phase6-", "i") });
    await disconnectDatabase();
  });

  it("1. Unauthenticated request to create category is rejected with HTTP 401", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .send({ name: "Unauth Category" });

    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it("2. Student role calling POST /api/v1/categories is rejected with HTTP 403 Forbidden", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .set("Cookie", studentCookie)
      .send({ name: "Student Made Category" });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("3. Instructor role calling POST /api/v1/categories is rejected with HTTP 403 Forbidden", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .set("Cookie", instructorCookie)
      .send({ name: "Instructor Made Category" });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("4. Admin role creates a new Category with slug and default active status", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .set("Cookie", adminCookie)
      .send({
        name: `Cloud DevOps ${Date.now()}`,
        slug: testCategorySlug,
        description: "Cloud computing and infrastructure automation.",
        iconName: "Cpu",
        order: 10,
        featuredTopics: ["AWS", "Docker", "Kubernetes"],
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.slug, testCategorySlug);
    assert.equal(res.body.data.status, CATEGORY_STATUS.ACTIVE);
    testCategoryId = res.body.data.id || res.body.data._id;
  });

  it("5. Validation rejects duplicate category slug with HTTP 409 Conflict", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .set("Cookie", adminCookie)
      .send({
        name: `Different Name ${Date.now()}`,
        slug: testCategorySlug,
        description: "Duplicate slug attempt",
      });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
  });

  it("6. Validation rejects category name shorter than 2 characters with HTTP 400", async () => {
    const res = await request(app)
      .post("/api/v1/categories")
      .set("Cookie", adminCookie)
      .send({
        name: "A",
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it("7. Public endpoint GET /api/v1/categories lists active categories", async () => {
    const res = await request(app).get("/api/v1/categories");

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    const found = res.body.data.find((c) => c.slug === testCategorySlug);
    assert.ok(found, "Newly created active category should be listed publicly");
    assert.equal(typeof found.courseCount, "number");
  });

  it("8. Public endpoint GET /api/v1/categories/:slug returns category details", async () => {
    const res = await request(app).get(`/api/v1/categories/${testCategorySlug}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.slug, testCategorySlug);
  });

  it("9. Admin can update category status to inactive (hidden from public listing)", async () => {
    const updateRes = await request(app)
      .put(`/api/v1/categories/${testCategoryId}`)
      .set("Cookie", adminCookie)
      .send({
        status: CATEGORY_STATUS.INACTIVE,
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.status, CATEGORY_STATUS.INACTIVE);

    // Verify it is now hidden from public listing
    const publicListRes = await request(app).get("/api/v1/categories");
    const foundInPublic = publicListRes.body.data.find((c) => c.slug === testCategorySlug);
    assert.equal(foundInPublic, undefined, "Inactive category must not appear in public listing");

    // Public detail request for inactive category returns 404
    const publicDetailRes = await request(app).get(`/api/v1/categories/${testCategorySlug}`);
    assert.equal(publicDetailRes.status, 404);
  });

  it("10. Admin endpoint GET /api/v1/categories/admin/all includes inactive categories", async () => {
    const res = await request(app)
      .get("/api/v1/categories/admin/all")
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    const found = res.body.data.find((c) => c.slug === testCategorySlug);
    assert.ok(found, "Inactive category must appear in admin list");
    assert.equal(found.status, CATEGORY_STATUS.INACTIVE);
  });

  it("11. Admin can delete category when no courses are attached", async () => {
    const res = await request(app)
      .delete(`/api/v1/categories/${testCategoryId}`)
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const checkRes = await request(app)
      .get("/api/v1/categories/admin/all")
      .set("Cookie", adminCookie);
    const found = checkRes.body.data.find((c) => c.slug === testCategorySlug);
    assert.equal(found, undefined, "Deleted category must be removed");
    testCategoryId = null;
  });
});

