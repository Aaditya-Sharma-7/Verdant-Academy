const mongoose = require("mongoose");

const assignmentAttachmentSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: "" },
    url: { type: String, trim: true, default: "" },
    publicId: { type: String, trim: true, default: "" },
    fileType: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const classroomAssignmentSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Creator reference is required"],
    },
    title: {
      type: String,
      required: [true, "Assignment title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Assignment description is required"],
      trim: true,
      maxlength: [10000, "Description cannot exceed 10000 characters"],
    },
    instructions: {
      type: String,
      trim: true,
      default: "",
      maxlength: [10000, "Instructions cannot exceed 10000 characters"],
    },
    attachments: {
      type: [assignmentAttachmentSchema],
      default: [],
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },
    maxMarks: {
      type: Number,
      required: [true, "Maximum marks is required"],
      min: [1, "Maximum marks must be at least 1"],
      default: 100,
    },
    allowResubmission: {
      type: Boolean,
      default: false,
    },
    allowLateSubmission: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "published",
      index: true,
    },
    publishedNotifiedAt: {
      type: Date,
      default: null,
    },
    deadlineReminderSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

classroomAssignmentSchema.index({ course: 1, status: 1, dueDate: 1 });

const ClassroomAssignment = mongoose.model(
  "ClassroomAssignment",
  classroomAssignmentSchema
);

module.exports = ClassroomAssignment;
