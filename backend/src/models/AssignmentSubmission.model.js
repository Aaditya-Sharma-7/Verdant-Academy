const mongoose = require("mongoose");

const submissionFileSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: "" },
    url: { type: String, trim: true, required: true },
    publicId: { type: String, trim: true, default: "" },
    fileType: { type: String, trim: true, default: "" },
    fileSize: { type: Number, default: 0 },
  },
  { _id: false }
);

const submissionHistorySchema = new mongoose.Schema(
  {
    attemptNumber: { type: Number, required: true },
    textResponse: { type: String, default: "" },
    externalLink: { type: String, default: "" },
    files: { type: [submissionFileSchema], default: [] },
    submittedAt: { type: Date, required: true },
    isLate: { type: Boolean, default: false },
    marksAwarded: { type: Number, default: null },
    feedback: { type: String, default: "" },
    evaluatedAt: { type: Date, default: null },
  },
  { _id: false }
);

const assignmentSubmissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ClassroomAssignment",
      required: [true, "Assignment reference is required"],
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student reference is required"],
      index: true,
    },
    status: {
      type: String,
      enum: ["submitted", "late", "evaluated"],
      default: "submitted",
      index: true,
    },
    textResponse: {
      type: String,
      trim: true,
      default: "",
      maxlength: [20000, "Text response cannot exceed 20000 characters"],
    },
    externalLink: {
      type: String,
      trim: true,
      default: "",
      maxlength: [2000, "External link cannot exceed 2000 characters"],
    },
    files: {
      type: [submissionFileSchema],
      default: [],
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    attemptNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
    isLate: {
      type: Boolean,
      default: false,
    },
    history: {
      type: [submissionHistorySchema],
      default: [],
    },
    marksAwarded: {
      type: Number,
      default: null,
      min: [0, "Marks cannot be negative"],
    },
    feedback: {
      type: String,
      trim: true,
      default: "",
      maxlength: [5000, "Feedback cannot exceed 5000 characters"],
    },
    evaluatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    evaluatedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

assignmentSubmissionSchema.index(
  { assignment: 1, student: 1 },
  { unique: true }
);
assignmentSubmissionSchema.index({ course: 1, assignment: 1, status: 1 });

const AssignmentSubmission = mongoose.model(
  "AssignmentSubmission",
  assignmentSubmissionSchema
);

module.exports = AssignmentSubmission;
