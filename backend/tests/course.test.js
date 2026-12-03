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
const { USER_ROLES, COURSE_STATUS, COURSE_LEVEL } = require("../src/config/constants.config");

describe("Phase 6 - Courses Module Suite", () => {
  let adminCookie = null;
  let studentCookie = null;
  let instructorACookie = null;
  let instructorBCookie = null;

  let testCategory = null;
  let courseAId = null;
  let courseASlug = null;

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
    const studentEmail = "course.student@verdantacademy.com";
    await User.deleteOne({ email: studentEmail });
    const studentRegisterRes = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Course Student",
        email: studentEmail,
        password: "StudentPass!2026",
      });
    studentCookie = studentRegisterRes.headers["set-cookie"][0];

    // 3. Instructor A Login
    const instructorAEmail = "instructor.a@verdantacademy.com";
    await User.deleteOne({ email: instructorAEmail });
    await User.create({
      name: "Instructor Alice",
      email: instructorAEmail,
      password: "InstructorAPass!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
    });
    const instALoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: instructorAEmail,
        password: "InstructorAPass!2026",
        expectedRole: USER_ROLES.INSTRUCTOR,
      });
    instructorACookie = instALoginRes.headers["set-cookie"][0];

    // 4. Instructor B Login
    const instructorBEmail = "instructor.b@verdantacademy.com";
    await User.deleteOne({ email: instructorBEmail });
    await User.create({
      name: "Instructor Bob",
      email: instructorBEmail,
      password: "InstructorBPass!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
    });
    const instBLoginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: instructorBEmail,
        password: "InstructorBPass!2026",
        expectedRole: USER_ROLES.INSTRUCTOR,
      });
    instructorBCookie = instBLoginRes.headers["set-cookie"][0];

    // 5. Seed Test Category
    const catSlug = `course-test-cat-${Date.now()}`;
    testCategory = await Category.create({
      name: `Course Test Category ${Date.now()}`,
      slug: catSlug,
      description: "Category for course tests",
      iconName: "Code2",
      status: "active",
    });
  });

  after(async () => {
    if (courseAId) {
      await Course.findByIdAndDelete(courseAId);
    }
    if (testCategory) {
      await Category.findByIdAndDelete(testCategory._id);
    }
    await Course.deleteMany({ slug: new RegExp("^phase6-", "i") });
    await disconnectDatabase();
  });

  it("1. Unauthenticated request to create course is rejected with HTTP 404", async () => {
    const res = await request(app)
      .post("/api/v1/courses")
      .send({ title: "Unauthenticated Course" });

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("2. Student role calling POST /api/v1/courses is rejected with HTTP 404", async () => {
    const res = await request(app)
      .post("/api/v1/courses")
      .set("Cookie", studentCookie)
      .send({
        title: "Student Trying to Create Course",
        description: "Valid description over 10 characters",
        category: testCategory._id,
        price: 29.99,
      });

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("3. Validation rejects course with missing title or non-existent category", async () => {
    const res = await request(app)
      .post("/api/v1/courses")
      .set("Cookie", instructorACookie)
      .send({
        title: "No", // < 3 chars
        description: "Too short", // < 10 chars
        category: "non-existent-cat-slug",
        price: -5, // negative price
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it("4. Instructor A creates a valid course draft (status='draft')", async () => {
    const res = await request(app)
      .post("/api/v1/courses")
      .set("Cookie", instructorACookie)
      .send({
        title: `Next.js Masterclass ${Date.now()}`,
        subtitle: "Production web applications with Next.js",
        description: "Complete course on Next.js, server components, and Tailwind CSS.",
        category: testCategory._id,
        level: COURSE_LEVEL.INTERMEDIATE,
        price: 49.99,
        originalPrice: 79.99,
        discount: 37,
        tags: ["Next.js", "React", "TypeScript"],
        learningOutcomes: ["Build apps", "Deploy to production"],
        requirements: ["Basic JS"],
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, COURSE_STATUS.DRAFT);
    courseAId = res.body.data.id || res.body.data._id;
    courseASlug = res.body.data.slug;
    assert.ok(courseAId);
    assert.ok(courseASlug);
  });

  it("5. Ownership check: Instructor B cannot edit Instructor A's course (HTTP 403 Forbidden)", async () => {
    const res = await request(app)
      .put(`/api/v1/courses/instructor/${courseAId}`)
      .set("Cookie", instructorBCookie)
      .send({
        title: "Malicious Title Overwrite by Instructor B",
      });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("6. Ownership check: Instructor B cannot delete Instructor A's course (HTTP 403 Forbidden)", async () => {
    const res = await request(app)
      .delete(`/api/v1/courses/instructor/${courseAId}`)
      .set("Cookie", instructorBCookie);

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("7. Public Catalog rule: Draft courses are NEVER exposed in GET /api/v1/courses", async () => {
    const res = await request(app).get("/api/v1/courses");

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    const found = res.body.data.find((c) => c.slug === courseASlug);
    assert.equal(found, undefined, "Draft course must not appear in public catalog");
  });

  it("8. Public Course Detail: Anonymous request to GET /api/v1/courses/:slug returns HTTP 404 for drafts", async () => {
    const res = await request(app).get(`/api/v1/courses/${courseASlug}`);

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("9. Course Owner (Instructor A) can view their draft course with authentication", async () => {
    const res = await request(app)
      .get(`/api/v1/courses/${courseASlug}`)
      .set("Cookie", instructorACookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.slug, courseASlug);
  });

  it("10. Instructor A can submit draft course for Admin approval (status='pending_approval')", async () => {
    const res = await request(app)
      .patch(`/api/v1/courses/instructor/${courseAId}/submit`)
      .set("Cookie", instructorACookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, COURSE_STATUS.PENDING_APPROVAL);
    assert.ok(res.body.data.approvalMetadata.submittedAt);
  });

  it("11. Admin can reject course with mandatory rejection reason (status='rejected')", async () => {
    // Missing reason fails validation
    const invalidRejectRes = await request(app)
      .patch(`/api/v1/courses/admin/${courseAId}/reject`)
      .set("Cookie", adminCookie)
      .send({ rejectionReason: "" });
    assert.equal(invalidRejectRes.status, 400);

    // Valid rejection succeeds
    const rejectRes = await request(app)
      .patch(`/api/v1/courses/admin/${courseAId}/reject`)
      .set("Cookie", adminCookie)
      .send({
        rejectionReason: "Please add a preview video and at least 3 lessons.",
        feedback: "Great start, but needs more initial lessons.",
      });

    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.data.status, COURSE_STATUS.REJECTED);
    assert.equal(
      rejectRes.body.data.approvalMetadata.rejectionReason,
      "Please add a preview video and at least 3 lessons."
    );
  });

  it("12. Instructor A can update rejected course and re-submit for approval", async () => {
    // Update course with curriculum lessons
    const updateRes = await request(app)
      .put(`/api/v1/courses/instructor/${courseAId}`)
      .set("Cookie", instructorACookie)
      .send({
        curriculum: [
          {
            title: "Module 1: Introduction",
            lessons: [
              { title: "Lesson 1: Overview", duration: "10 mins", durationMinutes: 10, isFreePreview: true },
              { title: "Lesson 2: Setup", duration: "15 mins", durationMinutes: 15, isFreePreview: false },
            ],
          },
        ],
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.status, COURSE_STATUS.DRAFT);
    assert.equal(updateRes.body.data.lessonsCount, 2);

    // Re-submit
    const reSubmitRes = await request(app)
      .patch(`/api/v1/courses/instructor/${courseAId}/submit`)
      .set("Cookie", instructorACookie);

    assert.equal(reSubmitRes.status, 200);
    assert.equal(reSubmitRes.body.data.status, COURSE_STATUS.PENDING_APPROVAL);
  });

  it("13. Admin can approve course (status='published', publishedAt set)", async () => {
    const res = await request(app)
      .patch(`/api/v1/courses/admin/${courseAId}/approve`)
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, COURSE_STATUS.PUBLISHED);
    assert.ok(res.body.data.publishedAt);
  });

  it("14. Public Catalog now lists the published course and supports category filtering", async () => {
    // Public list returns published course
    const listRes = await request(app).get("/api/v1/courses");
    assert.equal(listRes.status, 200);
    const found = listRes.body.data.find((c) => c.slug === courseASlug);
    assert.ok(found, "Approved course must appear in public catalog");

    // Filter by category slug
    const filterRes = await request(app).get(`/api/v1/courses?category=${testCategory.slug}`);
    assert.equal(filterRes.status, 200);
    assert.ok(filterRes.body.data.some((c) => c.slug === courseASlug));

    // Public detail returns full course data
    const detailRes = await request(app).get(`/api/v1/courses/${courseASlug}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.data.status, COURSE_STATUS.PUBLISHED);
    assert.equal(detailRes.body.data.instructor.name, "Instructor Alice");
  });

  it("15. Regression Check: Another instructor (Instructor B) cannot edit Instructor A's published course (HTTP 403)", async () => {
    const res = await request(app)
      .put(`/api/v1/courses/instructor/${courseAId}`)
      .set("Cookie", instructorBCookie)
      .send({
        title: "Malicious Edit on Published Course by Instructor B",
      });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("16. Regression Check: Instructor A editing published course transitions status to pending_approval", async () => {
    const res = await request(app)
      .put(`/api/v1/courses/instructor/${courseAId}`)
      .set("Cookie", instructorACookie)
      .send({
        subtitle: "Updated subtitle requiring fresh admin review",
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, COURSE_STATUS.PENDING_APPROVAL);
    assert.equal(res.body.data.subtitle, "Updated subtitle requiring fresh admin review");
  });

  it("17. Regression Check: Edited published course is immediately hidden from public catalog and detail", async () => {
    // 1. Must not appear in public catalog
    const catalogRes = await request(app).get("/api/v1/courses");
    assert.equal(catalogRes.status, 200);
    const foundInCatalog = catalogRes.body.data.find((c) => c.slug === courseASlug);
    assert.equal(foundInCatalog, undefined, "Course in pending_approval must be hidden from public catalog");

    // 2. Anonymous detail query must return 404
    const detailRes = await request(app).get(`/api/v1/courses/${courseASlug}`);
    assert.equal(detailRes.status, 404, "Anonymous request to pending_approval course must return 404");
  });

  it("18. Regression Check: Course becomes public again only after fresh Admin approval", async () => {
    // Admin approves the re-submitted course
    const approveRes = await request(app)
      .patch(`/api/v1/courses/admin/${courseAId}/approve`)
      .set("Cookie", adminCookie);

    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.data.status, COURSE_STATUS.PUBLISHED);

    // Course is now publicly accessible again
    const catalogRes = await request(app).get("/api/v1/courses");
    assert.equal(catalogRes.status, 200);
    const found = catalogRes.body.data.find((c) => c.slug === courseASlug);
    assert.ok(found, "Approved course must be visible in public catalog again");
  });

  it("19. Admin can unpublish and re-publish course", async () => {
    // Unpublish
    const unpubRes = await request(app)
      .patch(`/api/v1/courses/admin/${courseAId}/unpublish`)
      .set("Cookie", adminCookie);
    assert.equal(unpubRes.status, 200);
    assert.equal(unpubRes.body.data.status, COURSE_STATUS.DRAFT);

    // Verify hidden from public catalog again
    const checkRes = await request(app).get("/api/v1/courses");
    const foundAfterUnpub = checkRes.body.data.find((c) => c.slug === courseASlug);
    assert.equal(foundAfterUnpub, undefined);

    // Re-publish
    const repubRes = await request(app)
      .patch(`/api/v1/courses/admin/${courseAId}/publish`)
      .set("Cookie", adminCookie);
    assert.equal(repubRes.status, 200);
    assert.equal(repubRes.body.data.status, COURSE_STATUS.PUBLISHED);
  });

  it("20. Admin can delete course", async () => {
    const res = await request(app)
      .delete(`/api/v1/courses/admin/${courseAId}`)
      .set("Cookie", adminCookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const checkRes = await request(app).get(`/api/v1/courses/${courseASlug}`);
    assert.equal(checkRes.status, 404);
    courseAId = null;
  });
});

