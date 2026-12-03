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
const ClassroomPost = require("../src/models/ClassroomPost.model");
const StudyMaterial = require("../src/models/StudyMaterial.model");
const Upload = require("../src/models/Upload.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, COURSE_STATUS } = require("../src/config/constants.config");

describe("Classroom & Content Management API", () => {
  let adminCookie = null;
  let ownerInstructorCookie = null;
  let otherInstructorCookie = null;
  let enrolledStudentCookie = null;
  let unenrolledStudentCookie = null;

  let ownerInstructor = null;
  let otherInstructor = null;
  let enrolledStudent = null;
  let unenrolledStudent = null;
  let testCourse = null;
  let testCategory = null;

  let publishedLessonId = null;
  let draftLessonId = null;
  let announcementId = null;
  let activeNoticeId = null;
  let expiredNoticeId = null;
  let materialId = null;
  let uploadedVideoPublicId = null;

  const ts = Date.now();
  const ownerEmail = `classroom.owner.${ts}@verdantacademy.com`;
  const otherEmail = `classroom.other.${ts}@verdantacademy.com`;
  const enrolledEmail = `classroom.enrolled.${ts}@verdantacademy.com`;
  const unenrolledEmail = `classroom.unenrolled.${ts}@verdantacademy.com`;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    // Admin login
    const adminLoginRes = await request(app).post("/api/v1/auth/login").send({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      expectedRole: USER_ROLES.ADMIN,
    });
    assert.equal(adminLoginRes.status, 200, "Admin login failed");
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    // Create test users (verified & active)
    ownerInstructor = await User.create({
      name: "Classroom Owner Instructor",
      email: ownerEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    otherInstructor = await User.create({
      name: "Classroom Other Instructor",
      email: otherEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    enrolledStudent = await User.create({
      name: "Classroom Enrolled Student",
      email: enrolledEmail,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    unenrolledStudent = await User.create({
      name: "Classroom Unenrolled Student",
      email: unenrolledEmail,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });

    const loginUser = async (email, expectedRole) => {
      const res = await request(app).post("/api/v1/auth/login").send({
        email,
        password: "Password!2026",
        expectedRole,
      });
      assert.equal(res.status, 200, `Login failed for ${email}`);
      return res.headers["set-cookie"][0];
    };

    ownerInstructorCookie = await loginUser(ownerEmail, USER_ROLES.INSTRUCTOR);
    otherInstructorCookie = await loginUser(otherEmail, USER_ROLES.INSTRUCTOR);
    enrolledStudentCookie = await loginUser(enrolledEmail, USER_ROLES.STUDENT);
    unenrolledStudentCookie = await loginUser(unenrolledEmail, USER_ROLES.STUDENT);

    testCategory = await Category.findOne({ slug: "web-development" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Web Development",
        slug: "web-development",
        description: "Web development category",
      });
    }

    testCourse = await Course.create({
      title: `Classroom Integration Course ${ts}`,
      slug: `classroom-integration-course-${ts}`,
      subtitle: "Testing classroom workflow",
      description: "Full course description for classroom integration tests.",
      category: testCategory._id,
      instructor: ownerInstructor._id,
      price: 49,
      status: COURSE_STATUS.PUBLISHED,
      level: "beginner",
    });

    await Enrollment.create({
      student: enrolledStudent._id,
      course: testCourse._id,
      status: "active",
      enrolledAt: new Date(),
    });
  });

  after(async () => {
    if (testCourse) {
      await Lesson.deleteMany({ course: testCourse._id });
      await ClassroomPost.deleteMany({ course: testCourse._id });
      await StudyMaterial.deleteMany({ course: testCourse._id });
      await Enrollment.deleteMany({ course: testCourse._id });
      await Course.findByIdAndDelete(testCourse._id);
    }
    if (uploadedVideoPublicId) {
      await Upload.deleteMany({ publicId: uploadedVideoPublicId });
    }
    await User.deleteMany({
      email: { $in: [ownerEmail, otherEmail, enrolledEmail, unenrolledEmail] },
    });
    await disconnectDatabase();
  });

  it("1. Blocks unauthenticated and unenrolled students from accessing classroom", async () => {
    const unauthRes = await request(app).get(`/api/v1/classroom/${testCourse._id}`);
    assert.equal(unauthRes.status, 401);

    const unenrolledRes = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}`)
      .set("Cookie", unenrolledStudentCookie);
    assert.equal(unenrolledRes.status, 403);
  });

  it("2. Enforces instructor ownership restrictions", async () => {
    const otherGetRes = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}`)
      .set("Cookie", otherInstructorCookie);
    assert.equal(otherGetRes.status, 403);

    const otherPostRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/recorded-classes`)
      .set("Cookie", otherInstructorCookie)
      .send({
        title: "Unauthorized Class",
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        status: "published",
      });
    assert.equal(otherPostRes.status, 403);
  });

  it("3. Allows owning instructor to upload a video and CRUD recorded classes", async (t) => {
    const cloudinaryService = require("../src/services/cloudinary.service");
    t.mock.method(cloudinaryService, "uploadVideo", async () => ({
      publicId: `verdant-academy/videos/test-video-${ts}`,
      url: "https://res.cloudinary.com/demo/video/upload/test-lecture.mp4",
      secureUrl: "https://res.cloudinary.com/demo/video/upload/test-lecture.mp4",
      format: "mp4",
      bytes: 1024,
      resourceType: "video",
      duration: 2700,
    }));

    const uploadRes = await request(app)
      .post("/api/v1/uploads/video")
      .set("Cookie", ownerInstructorCookie)
      .attach("file", Buffer.from("fake-mp4-video-content"), {
        filename: "lecture-1.mp4",
        contentType: "video/mp4",
      });
    assert.equal(uploadRes.status, 201);
    assert.equal(uploadRes.body.success, true);
    assert.ok(uploadRes.body.data.url);
    uploadedVideoPublicId = uploadRes.body.data.publicId;

    const createPublishedRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/recorded-classes`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Lecture 1: Architecture Overview",
        description: "First recorded session",
        topic: "Module 1",
        videoUrl: uploadRes.body.data.secureUrl || uploadRes.body.data.url,
        videoPublicId: uploadedVideoPublicId,
        durationMinutes: 45,
        status: "published",
      });
    assert.equal(createPublishedRes.status, 201);
    publishedLessonId = createPublishedRes.body.data.id;

    const createDraftRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/recorded-classes`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Lecture 2: Draft Session",
        topic: "Module 2",
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        status: "draft",
      });
    assert.equal(createDraftRes.status, 201);
    draftLessonId = createDraftRes.body.data.id;

    const updateRes = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/recorded-classes/${publishedLessonId}`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Lecture 1: Architecture Deep Dive",
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.title, "Lecture 1: Architecture Deep Dive");
  });

  it("4. Allows owning instructor to create announcements, active/expired notices, and study materials", async () => {
    const annRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/posts`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        kind: "announcement",
        title: "Welcome to Week 1",
        description: "Please watch Lecture 1 before Friday.",
        isImportant: true,
        status: "published",
      });
    assert.equal(annRes.status, 201);
    announcementId = annRes.body.data.id;

    const draftAnnRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/posts`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        kind: "announcement",
        title: "Hidden Draft Announcement",
        description: "Not ready yet.",
        status: "draft",
      });
    assert.equal(draftAnnRes.status, 201);

    const activeNoticeRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/posts`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        kind: "notice",
        title: "Assignment 1 Deadline",
        description: "Submit your project repository link.",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: "published",
      });
    assert.equal(activeNoticeRes.status, 201);
    activeNoticeId = activeNoticeRes.body.data.id;

    const expiredNoticeRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/posts`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        kind: "notice",
        title: "Past Orientation Notice",
        description: "This notice has already expired.",
        expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        status: "published",
      });
    assert.equal(expiredNoticeRes.status, 201);
    expiredNoticeId = expiredNoticeRes.body.data.id;

    const matRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/materials`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        title: "Week 1 Slides PDF",
        description: "Lecture slides and diagrams",
        topic: "Module 1",
        fileUrl: "https://res.cloudinary.com/demo/raw/upload/sample.pdf",
        fileType: "pdf",
        fileSize: 204800,
        status: "published",
      });
    assert.equal(matRes.status, 201);
    materialId = matRes.body.data.id;
  });

  it("5. Enrolled student sees only published items, unread status, and notice expiry", async () => {
    const studentRes = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}`)
      .set("Cookie", enrolledStudentCookie);
    assert.equal(studentRes.status, 200);

    const data = studentRes.body.data;
    assert.equal(data.accessRole, "student");
    assert.equal(data.isManager, false);

    // Only published recorded class is visible
    assert.equal(data.recordedClasses.length, 1);
    assert.equal(data.recordedClasses[0].id, publishedLessonId);

    // Only published announcement is visible and initially unread
    assert.equal(data.announcements.length, 1);
    assert.equal(data.announcements[0].id, announcementId);
    assert.equal(data.announcements[0].isUnread, true);
    assert.equal(data.stats.unreadAnnouncementCount, 1);

    // Notices distinguish active vs expired
    assert.equal(data.notices.length, 2);
    assert.equal(data.stats.activeNoticesCount, 1);
    const activeNotice = data.notices.find((n) => n.id === activeNoticeId);
    const expiredNotice = data.notices.find((n) => n.id === expiredNoticeId);
    assert.equal(activeNotice.isExpired, false);
    assert.equal(expiredNotice.isExpired, true);

    // Study materials
    assert.equal(data.studyMaterials.length, 1);
    assert.equal(data.studyMaterials[0].id, materialId);

    // Mark announcement as read
    const readRes = await request(app)
      .patch(`/api/v1/classroom/${testCourse._id}/posts/${announcementId}/read`)
      .set("Cookie", enrolledStudentCookie);
    assert.equal(readRes.status, 200);

    const afterReadRes = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}`)
      .set("Cookie", enrolledStudentCookie);
    assert.equal(afterReadRes.body.data.stats.unreadAnnouncementCount, 0);
    assert.equal(afterReadRes.body.data.announcements[0].isUnread, false);

    // Student cannot mutate classroom content
    const studentMutateRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/materials`)
      .set("Cookie", enrolledStudentCookie)
      .send({
        title: "Unauthorized Material",
        fileUrl: "https://example.com/file.pdf",
      });
    assert.equal(studentMutateRes.status, 403);
  });

  it("6. Admin can view all content (including drafts) and moderate/delete across courses", async () => {
    const adminRes = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}`)
      .set("Cookie", adminCookie);
    assert.equal(adminRes.status, 200);

    const data = adminRes.body.data;
    assert.equal(data.accessRole, "admin");
    assert.equal(data.isManager, true);
    // Admin sees both published and draft recorded classes & announcements
    assert.equal(data.recordedClasses.length, 2);
    assert.equal(data.announcements.length, 2);

    // Admin moderates (archives) instructor's study material
    const moderateRes = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/materials/${materialId}`)
      .set("Cookie", adminCookie)
      .send({ status: "archived" });
    assert.equal(moderateRes.status, 200);
    assert.equal(moderateRes.body.data.status, "archived");

    // Student no longer sees archived study material
    const studentAfterArchive = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}`)
      .set("Cookie", enrolledStudentCookie);
    assert.equal(studentAfterArchive.body.data.studyMaterials.length, 0);

    // Admin deletes draft recorded class and post
    const delLessonRes = await request(app)
      .delete(`/api/v1/classroom/${testCourse._id}/recorded-classes/${draftLessonId}`)
      .set("Cookie", adminCookie);
    assert.equal(delLessonRes.status, 200);

    const delPostRes = await request(app)
      .delete(`/api/v1/classroom/${testCourse._id}/posts/${expiredNoticeId}`)
      .set("Cookie", adminCookie);
    assert.equal(delPostRes.status, 200);
  });
});
