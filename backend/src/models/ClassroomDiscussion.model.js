const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: "" },
    url: { type: String, trim: true, default: "" },
    publicId: { type: String, trim: true, default: "" },
    fileType: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const discussionReplySchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    body: {
      type: String,
      required: [true, "Reply content is required"],
      trim: true,
      maxlength: [4000, "Reply cannot exceed 4000 characters"],
    },
    attachment: {
      type: attachmentSchema,
      default: null,
    },
    isInstructorReply: {
      type: Boolean,
      default: false,
    },
    isHidden: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const classroomDiscussionSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Author reference is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Question title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Question description is required"],
      trim: true,
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    attachment: {
      type: attachmentSchema,
      default: null,
    },
    status: {
      type: String,
      enum: ["open", "resolved"],
      default: "open",
      index: true,
    },
    isPinned: {
      type: Boolean,
      default: false,
      index: true,
    },
    isHidden: {
      type: Boolean,
      default: false,
      index: true,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    replies: {
      type: [discussionReplySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

classroomDiscussionSchema.index({ course: 1, isPinned: -1, createdAt: -1 });
classroomDiscussionSchema.index({ course: 1, status: 1, isHidden: 1 });

const ClassroomDiscussion = mongoose.model(
  "ClassroomDiscussion",
  classroomDiscussionSchema
);

module.exports = ClassroomDiscussion;
