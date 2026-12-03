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
const Progress = require("../src/models/Progress.model");
const Upload = require("../src/models/Upload.model");
const uploadsService = require("../src/modules/uploads/uploads.service");
const lessonsService = require("../src/modules/lessons/lessons.service");
const cloudinaryService = require("../src/services/cloudinary.service");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const {
  USER_ROLES,
  COURSE_STATUS,
  VIDEO_PROVIDER,
} = require("../src/config/constants.config");

describe("Phase 7 - Backward-Compatible Lesson Manager & Upload Metadata Suite", () => {
  let adminCookie = null;
  let instructorCookie = null;
  let studentCookie = null;
  let instructorUser = null;
  let studentUser = null;
  let testCatId = null;
  let course1TestId = null;
  let course2TestId = null;
  let migratedLessonId = null;
  let stagedLessonId = null;
  let uploadedPublicId = null;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    // Sync partial index on Lesson
    await Lesson.syncIndexes();

    const adminRes = await request(app).post("/api/v1/auth/login").send({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      expectedRole: USER_ROLES.ADMIN,
    });
    adminCookie = adminRes.headers["set-cookie"][0];

    const instEmail = "phase7.compat.inst@verdantacademy.com";
    await User.deleteOne({ email: instEmail });
    instructorUser = await User.create({
      name: "Phase7 Compat Instructor",
      email: instEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    const instLogin = await request(app).post("/api/v1/auth/login").send({
      email: instEmail,
      password: "Password!2026",
      expectedRole: USER_ROLES.INSTRUCTOR,
    });
    instructorCookie = instLogin.headers["set-cookie"][0];

    const stuEmail = "phase7.compat.stu@verdantacademy.com";
    await User.deleteOne({ email: stuEmail });
    await request(app).post("/api/v1/auth/register").send({
      name: "Phase7 Compat Student",
      email: stuEmail,
      password: "Password!2026",
    });
    const stuLogin = await request(app).post("/api/v1/auth/login").send({
      email: stuEmail,
      password: "Password!2026",
      expectedRole: USER_ROLES.STUDENT,
    });
    studentCookie = stuLogin.headers["set-cookie"][0];
    studentUser = await User.findOne({ email: stuEmail });

    const cat = await Category.create({
      name: `Phase7 Compat Cat ${Date.now()}`,
      description: "Test category",
      status: "active",
    });
    testCatId = cat._id;

    // Create Course A with 2 legacy embedded lessons (simulating unmigrated embedded curriculum)
    const courseA = await Course.create({
      title: `Phase7 Compat Course A ${Date.now()}`,
      description: "Course A with embedded legacy lessons",
      category: testCatId,
      instructor: instructorUser._id,
      price: 40,
      originalPrice: 20,
      status: COURSE_STATUS.PUBLISHED,
      lessonsCount: 2,
      curriculum: [
        {
          id: "sec-1",
          title: "Module 1: Getting Started",
          lessons: [
            {
              id: "les-1-1",
              title: "Course Overview & Objectives",
              duration: "08:30",
              durationMinutes: 9,
              isFreePreview: true,
              description: "Intro",
            },
            {
              id: "les-1795424324758",
              title: "HTML",
              duration: "12:00",
              durationMinutes: 10,
              isFreePreview: false,
              description: "",
            },
          ],
        },
      ],
    });
    course1TestId = courseA._id;

    // Create isolated Course B
    const courseB = await Course.create({
      title: `Phase7 Compat Course B ${Date.now()}`,
      description: "Isolated Course B",
      category: testCatId,
      instructor: instructorUser._id,
      price: 50,
      originalPrice: 50,
      status: COURSE_STATUS.PUBLISHED,
      lessonsCount: 1,
      curriculum: [
        {
          id: "sec-1",
          title: "Recorded Classes",
          lessons: [
            {
              id: "les-b-1",
              title: "Course B Lesson 1",
              duration: "10m",
              durationMinutes: 10,
              isFreePreview: false,
              description: "",
            },
          ],
        },
      ],
    });
    course2TestId = courseB._id;

    await Enrollment.create({
      student: studentUser._id,
      course: course1TestId,
      status: "active",
    });
  });

  after(async () => {
    await Progress.deleteMany({ course: { $in: [course1TestId, course2TestId] } });
    await Enrollment.deleteMany({ course: { $in: [course1TestId, course2TestId] } });
    await Lesson.deleteMany({ course: { $in: [course1TestId, course2TestId] } });
    if (uploadedPublicId) {
      await Upload.deleteOne({ publicId: uploadedPublicId });
    }
    await Course.deleteMany({ _id: { $in: [course1TestId, course2TestId] } });
    if (testCatId) await Category.deleteOne({ _id: testCatId });
    await User.deleteMany({
      email: {
        $in: [
          "phase7.compat.inst@verdantacademy.com",
          "phase7.compat.stu@verdantacademy.com",
        ],
      },
    });
    await disconnectDatabase();
  });

  it("1. Preserves unmigrated embedded lessons when a new standalone Lesson is created", async () => {
    const res = await request(app)
      .post(`/api/v1/lessons/course/${course1TestId}`)
      .set("Cookie", instructorCookie)
      .send({
        title: "CSS Basics (Standalone)",
        sectionTitle: "Module 1: Getting Started",
        sectionOrder: 0,
        duration: "12m",
        durationMinutes: 12,
        isPublished: false,
        videoProvider: VIDEO_PROVIDER.YOUTUBE,
        videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      });

    assert.equal(res.status, 201);
    stagedLessonId = res.body.data._id;

    // Course A remains published because the new lesson is staged (isPublished: false)
    const courseA = await Course.findById(course1TestId).lean();
    assert.equal(courseA.status, COURSE_STATUS.PUBLISHED);

    // Embedded unmigrated lessons are preserved in curriculum without duplicates
    const sec1Lessons = courseA.curriculum[0].lessons;
    assert.equal(sec1Lessons.length, 2);
    assert.deepEqual(
      sec1Lessons.map((l) => l.id),
      ["les-1-1", "les-1795424324758"]
    );
    assert.equal(courseA.lessonsCount, 2);
  });

  it("2. Staged unapproved lesson is hidden from enrolled students and public, but visible to instructor/admin", async () => {
    const stuListRes = await request(app)
      .get(`/api/v1/lessons/course/${course1TestId}`)
      .set("Cookie", studentCookie);
    assert.equal(stuListRes.status, 200);
    assert.equal(stuListRes.body.data.length, 0);

    const stuSingleRes = await request(app)
      .get(`/api/v1/lessons/${stagedLessonId}`)
      .set("Cookie", studentCookie);
    assert.equal(stuSingleRes.status, 404);

    const instListRes = await request(app)
      .get(`/api/v1/lessons/course/${course1TestId}`)
      .set("Cookie", instructorCookie);
    assert.equal(instListRes.status, 200);
    assert.equal(instListRes.body.data.length, 1);
  });

  it("3. Migrating a legacy lesson preserves legacyId in Course.curriculum without duplicates", async () => {
    const res = await request(app)
      .post(`/api/v1/lessons/course/${course1TestId}`)
      .set("Cookie", adminCookie)
      .send({
        title: "Course Overview & Objectives",
        sectionTitle: "Module 1: Getting Started",
        sectionOrder: 0,
        order: 0,
        duration: "08:30",
        durationMinutes: 9,
        isFreePreview: true,
        legacyId: "les-1-1",
      });

    assert.equal(res.status, 201);
    migratedLessonId = res.body.data._id;
    assert.equal(res.body.data.legacyId, "les-1-1");

    const courseA = await Course.findById(course1TestId).lean();
    const sec1Lessons = courseA.curriculum[0].lessons;
    assert.equal(sec1Lessons.length, 2);
    assert.deepEqual(
      sec1Lessons.map((l) => l.id),
      ["les-1-1", "les-1795424324758"]
    );
    assert.equal(courseA.lessonsCount, 2);
    assert.equal(courseA.durationLabel, "0h 19m");
  });

  it("4. Duplicate legacyId in the same course is rejected with HTTP 409, while allowed in Course B", async () => {
    const dupRes = await request(app)
      .post(`/api/v1/lessons/course/${course1TestId}`)
      .set("Cookie", adminCookie)
      .send({
        title: "Duplicate Legacy Lesson",
        legacyId: "les-1-1",
      });
    assert.equal(dupRes.status, 409);

    const otherCourseRes = await request(app)
      .post(`/api/v1/lessons/course/${course2TestId}`)
      .set("Cookie", adminCookie)
      .send({
        title: "Course B Legacy Lesson",
        sectionTitle: "Recorded Classes",
        legacyId: "les-1-1",
      });
    assert.equal(otherCourseRes.status, 201);
  });

  it("5. Admin approving staged lesson publishes it into curriculum and preserves ObjectId Progress", async () => {
    const approveRes = await request(app)
      .put(`/api/v1/lessons/${stagedLessonId}`)
      .set("Cookie", adminCookie)
      .send({ isPublished: true });
    assert.equal(approveRes.status, 200);

    const courseA = await Course.findById(course1TestId).lean();
    assert.equal(courseA.status, COURSE_STATUS.PUBLISHED);
    assert.equal(courseA.lessonsCount, 3);

    // Existing ObjectId Lesson progress tracking works seamlessly
    const prog = await Progress.create({
      student: studentUser._id,
      course: course1TestId,
      completedLessons: [{ lesson: migratedLessonId }],
      currentLesson: stagedLessonId,
      percent: 50,
    });
    assert.equal(prog.completedLessons[0].lesson.toString(), migratedLessonId);
  });

  it("6. Upload metadata persists optional originalFilename, duration, course, and lesson references", async () => {
    const fakeFile = {
      buffer: Buffer.from("fake-mp4-content"),
      originalname: "mern-intro-lesson.mp4",
      size: 1024,
    };

    const origUploadVideo = cloudinaryService.uploadVideo;
    const stubPublicId = `videos/phase7_stub_${Date.now()}`;
    cloudinaryService.uploadVideo = async () => ({
      publicId: stubPublicId,
      url: `https://res.cloudinary.com/demo/video/upload/${stubPublicId}.mp4`,
      secureUrl: `https://res.cloudinary.com/demo/video/upload/${stubPublicId}.mp4`,
      bytes: 1024,
      format: "mp4",
      duration: 510,
    });

    try {
      const result = await uploadsService.uploadVideo(fakeFile, instructorUser, {
        folder: "videos",
        courseId: course1TestId.toString(),
        lessonId: migratedLessonId.toString(),
      });

      uploadedPublicId = result.publicId;
      const savedUpload = await Upload.findOne({ publicId: uploadedPublicId }).lean();
      assert.ok(savedUpload);
      assert.equal(savedUpload.originalFilename, "mern-intro-lesson.mp4");
      assert.equal(savedUpload.duration, 510);
      assert.equal(savedUpload.course.toString(), course1TestId.toString());
      assert.equal(savedUpload.lesson.toString(), migratedLessonId.toString());
    } finally {
      cloudinaryService.uploadVideo = origUploadVideo;
    }
  });

  it("7. Course B isolation: Course A sync never alters Course B's unmigrated embedded lesson", async () => {
    await lessonsService.syncCourseCurriculum(course1TestId);
    const courseB = await Course.findById(course2TestId).lean();
    const lesB1 = courseB.curriculum[0].lessons.find((l) => l.id === "les-b-1");
    assert.ok(lesB1);
    assert.equal(lesB1.title, "Course B Lesson 1");
  });
});
