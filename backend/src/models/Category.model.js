const mongoose = require("mongoose");
const { CATEGORY_STATUS } = require("../config/constants.config");
const { slugify } = require("../utils/slug");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Category name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
      unique: true,
    },
    slug: {
      type: String,
      required: [true, "Category slug is required"],
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      default: "",
    },
    longDescription: {
      type: String,
      trim: true,
      maxlength: [2000, "Long description cannot exceed 2000 characters"],
      default: "",
    },
    iconName: {
      type: String,
      trim: true,
      default: "Code2",
    },
    image: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: {
        values: [CATEGORY_STATUS.ACTIVE, CATEGORY_STATUS.INACTIVE],
        message: "{VALUE} is not a valid category status",
      },
      default: CATEGORY_STATUS.ACTIVE,
      index: true,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    featuredTopics: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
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

categorySchema.pre("validate", function () {
  if (this.name && !this.slug) {
    this.slug = slugify(this.name);
  }
});

// Text index for search
categorySchema.index({ name: "text", description: "text" });

const Category = mongoose.model("Category", categorySchema);

module.exports = Category;
