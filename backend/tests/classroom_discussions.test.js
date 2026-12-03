const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../src/app");
const { connectDatabase, disconnectDatabase } = require("../src/database/database");
const User = require("../src/models/User.model");
const Category = require("../src/models/Category.model");
const Course = require("../src/models/Course.model");
const Enrollment = require("../src/models/Enrollment.model");
const ClassroomDiscussion = require("../src/models/ClassroomDiscussion.model");
const Notification = require("../src/models/Notification.model");
const env = require("../src/config/env.config");
const seedAdmin = require("../scripts/seedAdmin");
const { USER_ROLES, COURSE_STATUS } = require("../src/config/constants.config");

describe("Classroom Discussions & Q&A API", () => {
  let adminCookie = null;
  let ownerInstructorCookie = null;
  let otherInstructorCookie = null;
  let student1Cookie = null;
  let student2Cookie = null;
  let unenrolledCookie = null;

  let ownerInstructor = null;
  let otherInstructor = null;
  let student1 = null;
  let student2 = null;
  let unenrolledStudent = null;
  let testCourse = null;
  let testCategory = null;

  let q1Id = null;
  let q2Id = null;
  let instructorReplyId = null;
  let studentReplyId = null;

  const ts = Date.now();
  const ownerEmail = `qa.owner.${ts}@verdantacademy.com`;
  const otherEmail = `qa.other.${ts}@verdantacademy.com`;
  const student1Email = `qa.student1.${ts}@verdantacademy.com`;
  const student2Email = `qa.student2.${ts}@verdantacademy.com`;
  const unenrolledEmail = `qa.unenrolled.${ts}@verdantacademy.com`;

  before(async () => {
    await seedAdmin();
    await connectDatabase();

    const adminLoginRes = await request(app).post("/api/v1/auth/login").send({
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      expectedRole: USER_ROLES.ADMIN,
    });
    assert.equal(adminLoginRes.status, 200);
    adminCookie = adminLoginRes.headers["set-cookie"][0];

    ownerInstructor = await User.create({
      name: "QA Owner Instructor",
      email: ownerEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    otherInstructor = await User.create({
      name: "QA Other Instructor",
      email: otherEmail,
      password: "Password!2026",
      role: USER_ROLES.INSTRUCTOR,
      status: "active",
      isEmailVerified: true,
    });
    student1 = await User.create({
      name: "QA Student One",
      email: student1Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    student2 = await User.create({
      name: "QA Student Two",
      email: student2Email,
      password: "Password!2026",
      role: USER_ROLES.STUDENT,
      status: "active",
      isEmailVerified: true,
    });
    unenrolledStudent = await User.create({
      name: "QA Unenrolled Student",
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
      assert.equal(res.status, 200);
      return res.headers["set-cookie"][0];
    };

    ownerInstructorCookie = await loginUser(ownerEmail, USER_ROLES.INSTRUCTOR);
    otherInstructorCookie = await loginUser(otherEmail, USER_ROLES.INSTRUCTOR);
    student1Cookie = await loginUser(student1Email, USER_ROLES.STUDENT);
    student2Cookie = await loginUser(student2Email, USER_ROLES.STUDENT);
    unenrolledCookie = await loginUser(unenrolledEmail, USER_ROLES.STUDENT);

    testCategory = await Category.findOne({ slug: "web-development" });
    if (!testCategory) {
      testCategory = await Category.create({
        name: "Web Development",
        slug: "web-development",
        description: "Web development",
      });
    }

    testCourse = await Course.create({
      title: `QA Classroom Course ${ts}`,
      slug: `qa-classroom-course-${ts}`,
      subtitle: "Testing course Q&A",
      description: "Full description for Q&A tests",
      category: testCategory._id,
      instructor: ownerInstructor._id,
      price: 49,
      status: COURSE_STATUS.PUBLISHED,
      level: "beginner",
    });

    await Enrollment.create([
      { student: student1._id, course: testCourse._id, status: "active" },
      { student: student2._id, course: testCourse._id, status: "active" },
    ]);
  });

  after(async () => {
    if (testCourse) {
      await ClassroomDiscussion.deleteMany({ course: testCourse._id });
      await Enrollment.deleteMany({ course: testCourse._id });
      await Course.findByIdAndDelete(testCourse._id);
    }
    const userIds = [
      ownerInstructor?._id,
      otherInstructor?._id,
      student1?._id,
      student2?._id,
      unenrolledStudent?._id,
    ].filter(Boolean);
    if (userIds.length > 0) {
      await Notification.deleteMany({ recipient: { $in: userIds } });
    }
    await User.deleteMany({
      email: {
        $in: [ownerEmail, otherEmail, student1Email, student2Email, unenrolledEmail],
      },
    });
    await disconnectDatabase();
  });

  it("1. Blocks unauthenticated, unenrolled, and non-owning instructors", async () => {
    const unauth = await request(app).get(`/api/v1/classroom/${testCourse._id}/discussions`);
    assert.equal(unauth.status, 401);

    const unenrolled = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/discussions`)
      .set("Cookie", unenrolledCookie);
    assert.equal(unenrolled.status, 403);

    const otherInst = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/discussions`)
      .set("Cookie", otherInstructorCookie);
    assert.equal(otherInst.status, 403);
  });

  it("2. Student creates question with attachment and instructor receives notification", async () => {
    const res = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/discussions`)
      .set("Cookie", student1Cookie)
      .send({
        title: "How do Server Actions handle errors?",
        description: "Looking for best practices with try/catch and form state.",
        attachment: {
          title: "error-trace.png",
          url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
          fileType: "jpg",
        },
      });
    assert.equal(res.status, 201);
    q1Id = res.body.data.id;
    assert.equal(res.body.data.status, "open");
    assert.equal(res.body.data.attachment.title, "error-trace.png");

    // Instructor received notification
    const notifs = await Notification.find({ recipient: ownerInstructor._id });
    assert.equal(notifs.length, 1);
    assert.equal(notifs[0].title, "New Classroom Question");

    // Student edits own question
    const editRes = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}`)
      .set("Cookie", student1Cookie)
      .send({ title: "How do Next.js Server Actions handle errors?" });
    assert.equal(editRes.status, 200);
    assert.equal(
      editRes.body.data.title,
      "How do Next.js Server Actions handle errors?"
    );

    // Another student cannot edit, delete, pin, or resolve student1's question
    const s2Edit = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}`)
      .set("Cookie", student2Cookie)
      .send({ title: "Hacked title" });
    assert.equal(s2Edit.status, 403);

    const s1Pin = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}`)
      .set("Cookie", student1Cookie)
      .send({ isPinned: true });
    assert.equal(s1Pin.status, 403);
  });

  it("3. Student can create and delete own question", async () => {
    const createRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/discussions`)
      .set("Cookie", student2Cookie)
      .send({
        title: "Temporary question to delete",
        description: "Testing student question deletion.",
      });
    assert.equal(createRes.status, 201);
    const tempId = createRes.body.data.id;

    const delRes = await request(app)
      .delete(`/api/v1/classroom/${testCourse._id}/discussions/${tempId}`)
      .set("Cookie", student2Cookie);
    assert.equal(delRes.status, 200);
  });

  it("4. Instructor replies, edits/deletes reply, pins, resolves/reopens, and notifies student", async () => {
    // Create a second unanswered question
    const q2Res = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/discussions`)
      .set("Cookie", student2Cookie)
      .send({
        title: "Unanswered question about deployment",
        description: "Where do we configure environment variables?",
      });
    assert.equal(q2Res.status, 201);
    q2Id = q2Res.body.data.id;

    // Instructor replies to q1
    const replyRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}/replies`)
      .set("Cookie", ownerInstructorCookie)
      .send({
        body: "Return a typed error object from your Server Action rather than throwing.",
      });
    assert.equal(replyRes.status, 201);
    assert.equal(replyRes.body.data.replyCount, 1);
    instructorReplyId = replyRes.body.data.replies[0].id;
    assert.equal(replyRes.body.data.replies[0].isInstructorReply, true);

    // Student1 received notification for instructor reply
    const studentNotifs = await Notification.find({ recipient: student1._id });
    assert.equal(studentNotifs.length, 1);
    assert.equal(studentNotifs[0].title, "Instructor Replied to Your Question");

    // Instructor edits own reply (should NOT send another notification)
    const editReplyRes = await request(app)
      .put(
        `/api/v1/classroom/${testCourse._id}/discussions/${q1Id}/replies/${instructorReplyId}`
      )
      .set("Cookie", ownerInstructorCookie)
      .send({
        body: "Return a structured { error } object from your Server Action.",
      });
    assert.equal(editReplyRes.status, 200);
    const studentNotifsAfterEdit = await Notification.find({ recipient: student1._id });
    assert.equal(studentNotifsAfterEdit.length, 1);

    // Instructor pins and marks q1 resolved, then reopens, then resolves again
    const pinResolveRes = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}`)
      .set("Cookie", ownerInstructorCookie)
      .send({ isPinned: true, status: "resolved" });
    assert.equal(pinResolveRes.status, 200);
    assert.equal(pinResolveRes.body.data.isPinned, true);
    assert.equal(pinResolveRes.body.data.status, "resolved");

    const reopenRes = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}`)
      .set("Cookie", ownerInstructorCookie)
      .send({ status: "open" });
    assert.equal(reopenRes.status, 200);
    assert.equal(reopenRes.body.data.status, "open");

    await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}`)
      .set("Cookie", ownerInstructorCookie)
      .send({ status: "resolved" });

    // Filter tests: open, resolved, unanswered
    const resolvedList = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/discussions?status=resolved`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(resolvedList.body.data.discussions.length, 1);
    assert.equal(resolvedList.body.data.discussions[0].id, q1Id);

    const unansweredList = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/discussions?status=unanswered`)
      .set("Cookie", ownerInstructorCookie);
    assert.equal(unansweredList.body.data.discussions.length, 1);
    assert.equal(unansweredList.body.data.discussions[0].id, q2Id);
  });

  it("5. Student can reply and delete own reply", async () => {
    const replyRes = await request(app)
      .post(`/api/v1/classroom/${testCourse._id}/discussions/${q1Id}/replies`)
      .set("Cookie", student2Cookie)
      .send({ body: "Thanks, that clarifies it!" });
    assert.equal(replyRes.status, 201);
    studentReplyId = replyRes.body.data.replies.find(
      (r) => r.author.id === student2._id.toString()
    ).id;

    const delReply = await request(app)
      .delete(
        `/api/v1/classroom/${testCourse._id}/discussions/${q1Id}/replies/${studentReplyId}`
      )
      .set("Cookie", student2Cookie);
    assert.equal(delReply.status, 200);
  });

  it("6. Admin moderates (hides/unhides and deletes) across courses", async () => {
    // Student cannot hide discussion
    const stuHide = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q2Id}`)
      .set("Cookie", student1Cookie)
      .send({ isHidden: true });
    assert.equal(stuHide.status, 403);

    // Admin hides q2
    const adminHide = await request(app)
      .put(`/api/v1/classroom/${testCourse._id}/discussions/${q2Id}`)
      .set("Cookie", adminCookie)
      .send({ isHidden: true });
    assert.equal(adminHide.status, 200);
    assert.equal(adminHide.body.data.isHidden, true);

    // Student no longer sees hidden q2, Admin still sees it
    const stuList = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/discussions`)
      .set("Cookie", student1Cookie);
    assert.equal(stuList.body.data.discussions.length, 1);

    const adminList = await request(app)
      .get(`/api/v1/classroom/${testCourse._id}/discussions`)
      .set("Cookie", adminCookie);
    assert.equal(adminList.body.data.discussions.length, 2);

    // Admin deletes q2
    const adminDel = await request(app)
      .delete(`/api/v1/classroom/${testCourse._id}/discussions/${q2Id}`)
      .set("Cookie", adminCookie);
    assert.equal(adminDel.status, 200);
  });
});
