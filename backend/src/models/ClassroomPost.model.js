const mongoose = require("mongoose");

const classroomPostSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: [true, "Course reference is required"],
      index: true,
    },
    kind: {
      type: String,
      enum: {
        values: ["announcement", "notice"],
        message: "{VALUE} is not a valid classroom post kind",
      },
      required: [true, "Post kind is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [4000, "Description cannot exceed 4000 characters"],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Author reference is required"],
    },
    isImportant: {
      type: Boolean,
      default: false,
    },
    attachment: {
      title: { type: String, trim: true, default: "" },
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
      fileType: { type: String, trim: true, default: "" },
    },
    publishDate: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: null,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: ["draft", "published", "archived"],
        message: "{VALUE} is not a valid post status",
      },
      default: "published",
      index: true,
    },
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id ? ret._id.toString() : doc._id?.toString();
        delete ret.__v;
        return ret;
      },
    },
  }
);

classroomPostSchema.index({ course: 1, kind: 1, status: 1, publishDate: -1 });

const ClassroomPost = mongoose.model("ClassroomPost", classroomPostSchema);

module.exports = ClassroomPost;
