const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Lesson = require("../src/models/Lesson.model");
const Enrollment = require("../src/models/Enrollment.model");
const { hashPassword } = require("../src/utils/password");
const {
  USER_ROLES,
  ACCOUNT_STATUS,
  COURSE_STATUS,
  LESSON_TYPE,
  VIDEO_PROVIDER,
} = require("../src/config/constants.config");

describe("Phase 7 - Lessons, Curriculum & Enrollment Access Suite", () => {
  let adminCookie = "";
  let instructorACookie = "";
  let instructorBCookie = "";
  let studentCookie = "";

  let instructorAId = null;
  let instructorBId = null;
  let studentId = null;
  let categoryId = null;
  let courseAId = null;
  let lesson1Id = null; // Free preview
  let lesson2Id = null; // Protected

  const adminEmail = "phase7.lesson.admin@example.com";
  const instructorAEmail = "phase7.instructorA@example.com";
  const instructorBEmail = "phase7.instructorB@example.com";
  const studentEmail = "phase7.lesson.student@example.com";
  const defaultPassword = "Password123!";

  before(async () => {
    await connectDatabase();

    // Clean up previous test artifacts
    await User.deleteMany({
      email: { $in: [adminEmail, instructorAEmail, instructorBEmail, studentEmail] },
    });
    await Category.deleteMany({ slug: "phase7-curriculum-cat" });
    await Course.deleteMany({ slug: { $regex: /phase7-curriculum/ } });

    const hashedPassword = await hashPassword(defaultPassword);

    const admin = await User.create({
      name: "Phase7 Admin",
      email: adminEmail,
      password: hashedPassword,
      role: USER_ROLES.ADMIN,
      status: ACCOUNT_STATUS.ACTIVE,
    });

    const instA = await User.create({
      name: "Phase7 Instructor A",
      email: instructorAEmail,
      password: hashedPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    instructorAId = instA._id.toString();

    const instB = await User.create({
      name: "Phase7 Instructor B",
      email: instructorBEmail,
      password: hashedPassword,
      role: USER_ROLES.INSTRUCTOR,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    instructorBId = instB._id.toString();

    const student = await User.create({
      name: "Phase7 Student",
      email: studentEmail,
      password: hashedPassword,
      role: USER_ROLES.STUDENT,
      status: ACCOUNT_STATUS.ACTIVE,
    });
    studentId = student._id.toString();

    // Log in all accounts
    const adminRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: adminEmail, password: defaultPassword });
    adminCookie = adminRes.headers["set-cookie"]?.[0] || "";

    const instARes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: instructorAEmail, password: defaultPassword });
    instructorACookie = instARes.headers["set-cookie"]?.[0] || "";

    const instBRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: instructorBEmail, password: defaultPassword });
    instructorBCookie = instBRes.headers["set-cookie"]?.[0] || "";

    const stuRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: studentEmail, password: defaultPassword });
    studentCookie = stuRes.headers["set-cookie"]?.[0] || "";

    // Create Category
    const cat = await Category.create({
      name: "Phase 7 Curriculum",
      slug: "phase7-curriculum-cat",
      description: "Category for curriculum testing",
      isActive: true,
      createdBy: admin._id,
    });
    categoryId = cat._id.toString();

    // Create Course owned by Instructor A (defaults to status: 'draft')
    const courseRes = await request(app)
      .post("/api/v1/courses")
      .set("Cookie", instructorACookie)
      .send({
        title: "Phase7 Full Course Architecture",
        description: "Comprehensive course designed for curriculum testing",
        category: categoryId,
        price: 99,
      });
    courseAId = courseRes.body.data._id;
  });

  after(async () => {
    if (courseAId) {
      await Lesson.deleteMany({ course: courseAId });
      await Course.findByIdAndDelete(courseAId);
    }
    if (categoryId) {
      await Category.findByIdAndDelete(categoryId);
    }
    await Enrollment.deleteMany({ student: studentId });
    await User.deleteMany({
      email: { $in: [adminEmail, instructorAEmail, instructorBEmail, studentEmail] },
    });
    await disconnectDatabase();
  });

  it("1. Unauthenticated request to create lesson returns HTTP 404", async () => {
    const res = await request(app)
      .post(`/api/v1/lessons/course/${courseAId}`)
      .send({ title: "Unauthorized Lesson" });

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("2. Student role calling create lesson returns HTTP 404", async () => {
    const res = await request(app)
      .post(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", studentCookie)
      .send({ title: "Student Illegal Lesson" });

    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("3. Instructor B cannot create a lesson for Instructor A's course (HTTP 403)", async () => {
    const res = await request(app)
      .post(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", instructorBCookie)
      .send({ title: "Instructor B Hijack Lesson" });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /do not have permission/i);
  });

  it("4. Instructor A creates Lesson 1 (Free Preview) for their course (HTTP 201)", async () => {
    const res = await request(app)
      .post(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", instructorACookie)
      .send({
        title: "Introduction and Course Overview",
        sectionTitle: "Module 1: Getting Started",
        description: "Welcome to the course! Free preview of our roadmap.",
        duration: "15m",
        durationMinutes: 15,
        isFreePreview: true,
        type: LESSON_TYPE.VIDEO,
        videoUrl: "https://www.youtube.com/watch?v=intro-preview",
        videoProvider: VIDEO_PROVIDER.YOUTUBE,
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.title, "Introduction and Course Overview");
    assert.equal(res.body.data.isFreePreview, true);
    lesson1Id = res.body.data._id;
  });

  it("5. Instructor A creates Lesson 2 (Protected, Not Preview) for their course (HTTP 201)", async () => {
    const res = await request(app)
      .post(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", instructorACookie)
      .send({
        title: "Deep Dive: Production Architecture",
        sectionTitle: "Module 1: Getting Started",
        description: "Secret production techniques for enrolled members.",
        duration: "45m",
        durationMinutes: 45,
        isFreePreview: false,
        type: LESSON_TYPE.VIDEO,
        videoUrl: "https://vimeo.com/76979871",
        videoProvider: VIDEO_PROVIDER.VIMEO,
        articleContent: "Exclusive member-only architectural notes.",
        resources: [
          {
            title: "Architecture Blueprint PDF",
            url: "https://res.cloudinary.com/verdant-demo/raw/upload/blueprint.pdf",
            fileType: "pdf",
            fileSize: 102400,
          },
        ],
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.isFreePreview, false);
    lesson2Id = res.body.data._id;
  });

  it("6. Course curriculum and duration metrics automatically synchronize with lessons", async () => {
    const course = await Course.findById(courseAId);
    assert.equal(course.lessonsCount, 2);
    // 15m + 45m = 60m = 1 hour
    assert.equal(course.durationHours, 1);
    assert.ok(course.curriculum.length >= 1);
    const section1 = course.curriculum[0];
    assert.equal(section1.title, "Module 1: Getting Started");
    assert.equal(section1.lessons.length, 2);
  });

  it("7. Draft Course Isolation: Anonymous request to draft course outline returns HTTP 404", async () => {
    // Course is in draft status
    const res = await request(app).get(`/api/v1/lessons/course/${courseAId}`);
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("8. Draft Course Isolation: Anonymous request to free preview of draft course returns HTTP 404", async () => {
    const res = await request(app).get(`/api/v1/lessons/${lesson1Id}`);
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it("9. Draft Course Isolation: Owning Instructor and Admin can view draft outline (HTTP 200)", async () => {
    const instRes = await request(app)
      .get(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", instructorACookie);
    assert.equal(instRes.status, 200);
    assert.equal(instRes.body.data.length, 2);

    const adminRes = await request(app)
      .get(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", adminCookie);
    assert.equal(adminRes.status, 200);
  });

  it("10. Published Course: Admin publishes course, allowing public outline access with protected media redacted", async () => {
    await Course.findByIdAndUpdate(courseAId, { status: COURSE_STATUS.PUBLISHED });

    const res = await request(app).get(`/api/v1/lessons/course/${courseAId}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 2);

    const previewLesson = res.body.data.find((l) => l.isFreePreview === true);
    const protectedLesson = res.body.data.find((l) => l.isFreePreview === false);

    // Free preview retains media
    assert.ok(previewLesson.videoUrl);

    // Protected lesson has media fields redacted
    assert.equal(protectedLesson.videoUrl, undefined);
    assert.equal(protectedLesson.articleContent, undefined);
    assert.equal(protectedLesson.resources, undefined);
  });

  it("11. Free preview lesson detail on published course: accessible to anonymous visitors (HTTP 200)", async () => {
    const res = await request(app).get(`/api/v1/lessons/${lesson1Id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.title, "Introduction and Course Overview");
    assert.ok(res.body.data.videoUrl);
  });

  it("12. Protected lesson detail on published course: unauthenticated request returns HTTP 401", async () => {
    const res = await request(app).get(`/api/v1/lessons/${lesson2Id}`);
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it("13. Protected lesson detail: non-enrolled student returns HTTP 403 Forbidden", async () => {
    const res = await request(app)
      .get(`/api/v1/lessons/${lesson2Id}`)
      .set("Cookie", studentCookie);

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /enrollment required/i);
  });

  it("14. Protected lesson detail: unrelated Instructor B returns HTTP 403 Forbidden", async () => {
    const res = await request(app)
      .get(`/api/v1/lessons/${lesson2Id}`)
      .set("Cookie", instructorBCookie);

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("15. Protected lesson detail: owning Instructor A and Admin can view full content (HTTP 200)", async () => {
    const instRes = await request(app)
      .get(`/api/v1/lessons/${lesson2Id}`)
      .set("Cookie", instructorACookie);
    assert.equal(instRes.status, 200);
    assert.ok(instRes.body.data.videoUrl);

    const adminRes = await request(app)
      .get(`/api/v1/lessons/${lesson2Id}`)
      .set("Cookie", adminCookie);
    assert.equal(adminRes.status, 200);
    assert.ok(adminRes.body.data.videoUrl);
  });

  it("16. Enrolled student access: after active enrollment, student can access protected lesson (HTTP 200)", async () => {
    await Enrollment.create({
      student: studentId,
      course: courseAId,
      status: "active",
    });

    const res = await request(app)
      .get(`/api/v1/lessons/${lesson2Id}`)
      .set("Cookie", studentCookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.videoUrl);
    assert.equal(res.body.data.articleContent, "Exclusive member-only architectural notes.");
  });

  it("17. Instructor B cannot update Instructor A's lesson (HTTP 403)", async () => {
    const res = await request(app)
      .put(`/api/v1/lessons/${lesson1Id}`)
      .set("Cookie", instructorBCookie)
      .send({ title: "Malicious Lesson Rename" });

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("18. Instructor A updating lesson on published course transitions status to pending_approval", async () => {
    // Ensure course is published
    await Course.findByIdAndUpdate(courseAId, { status: COURSE_STATUS.PUBLISHED });

    const res = await request(app)
      .put(`/api/v1/lessons/${lesson1Id}`)
      .set("Cookie", instructorACookie)
      .send({
        title: "Introduction to Advanced Architecture (Updated)",
        durationMinutes: 20,
      });

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    // Course status transitioned to pending_approval
    const course = await Course.findById(courseAId);
    assert.equal(course.status, COURSE_STATUS.PENDING_APPROVAL);
  });

  it("19. Reordering lessons: Instructor A can reorder; Instructor B is rejected (HTTP 403)", async () => {
    const badRes = await request(app)
      .patch(`/api/v1/lessons/course/${courseAId}/reorder`)
      .set("Cookie", instructorBCookie)
      .send({
        lessons: [
          { id: lesson2Id, order: 0 },
          { id: lesson1Id, order: 1 },
        ],
      });
    assert.equal(badRes.status, 403);

    const goodRes = await request(app)
      .patch(`/api/v1/lessons/course/${courseAId}/reorder`)
      .set("Cookie", instructorACookie)
      .send({
        lessons: [
          { id: lesson2Id, order: 0 },
          { id: lesson1Id, order: 1 },
        ],
      });
    assert.equal(goodRes.status, 200);
    assert.equal(goodRes.body.success, true);
  });

  it("20. Shared Asset Deletion Safety: Asset referenced by another lesson is not deleted from media storage", async () => {
    const sharedVideoId = "phase7_shared_video_asset";

    // Create Lesson X with shared asset
    const resX = await request(app)
      .post(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", instructorACookie)
      .send({
        title: "Shared Asset Lesson X",
        videoUrl: "https://www.youtube.com/watch?v=shared1",
        videoProvider: VIDEO_PROVIDER.YOUTUBE,
      });
    assert.equal(resX.status, 201);
    const lessonXId = resX.body.data._id;
    await Lesson.findByIdAndUpdate(lessonXId, { videoPublicId: sharedVideoId });

    // Create Lesson Y with same shared asset
    const resY = await request(app)
      .post(`/api/v1/lessons/course/${courseAId}`)
      .set("Cookie", instructorACookie)
      .send({
        title: "Shared Asset Lesson Y",
        videoUrl: "https://www.youtube.com/watch?v=shared2",
        videoProvider: VIDEO_PROVIDER.YOUTUBE,
      });
    assert.equal(resY.status, 201);
    const lessonYId = resY.body.data._id;
    await Lesson.findByIdAndUpdate(lessonYId, { videoPublicId: sharedVideoId });

    // Delete Lesson X
    const delXRes = await request(app)
      .delete(`/api/v1/lessons/${lessonXId}`)
      .set("Cookie", instructorACookie);
    assert.equal(delXRes.status, 200);

    // Verify Lesson Y still exists and has the shared publicId
    const lessonY = await Lesson.findById(lessonYId);
    assert.ok(lessonY);
    assert.equal(lessonY.videoPublicId, sharedVideoId);

    // Clean up Lesson Y
    await request(app)
      .delete(`/api/v1/lessons/${lessonYId}`)
      .set("Cookie", instructorACookie);
  });

  it("21. Instructor B cannot delete Instructor A's lesson (HTTP 403)", async () => {
    const res = await request(app)
      .delete(`/api/v1/lessons/${lesson1Id}`)
      .set("Cookie", instructorBCookie);

    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it("22. Instructor A can delete their lesson (HTTP 200), updating course metrics", async () => {
    const res = await request(app)
      .delete(`/api/v1/lessons/${lesson1Id}`)
      .set("Cookie", instructorACookie);

    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);

    const deleted = await Lesson.findById(lesson1Id);
    assert.equal(deleted, null);

    const course = await Course.findById(courseAId);
    assert.equal(course.lessonsCount, 1);
  });
});
