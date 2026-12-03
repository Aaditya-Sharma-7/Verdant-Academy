const mongoose = require("mongoose");

const uploadSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: [true, "publicId is required"],
      unique: true,
      index: true,
      trim: true,
    },
    resourceType: {
      type: String,
      enum: {
        values: ["image", "raw", "video"],
        message: "{VALUE} is not a valid resource type",
      },
      default: "image",
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Uploaded by user reference is required"],
      index: true,
    },
    url: {
      type: String,
      required: [true, "Asset URL is required"],
      trim: true,
    },
    secureUrl: {
      type: String,
      trim: true,
      default: "",
    },
    bytes: {
      type: Number,
      default: 0,
    },
    format: {
      type: String,
      trim: true,
      default: "",
    },
    folder: {
      type: String,
      trim: true,
      default: "",
    },
    originalFilename: {
      type: String,
      trim: true,
      default: "",
    },
    duration: {
      type: Number,
      min: [0, "Duration cannot be negative"],
      default: 0,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null,
      index: true,
    },
    lesson: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lesson",
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Upload = mongoose.model("Upload", uploadSchema);

module.exports = Upload;

