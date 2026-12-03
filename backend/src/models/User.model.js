const mongoose = require("mongoose");
const { USER_ROLES, ACCOUNT_STATUS } = require("../config/constants.config");
const { hashPassword, comparePassword } = require("../utils/password");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [emailRegex, "Please provide a valid email address"],
      index: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // Never return password in queries unless explicitly requested
    },
    role: {
      type: String,
      enum: {
        values: [USER_ROLES.ADMIN, USER_ROLES.INSTRUCTOR, USER_ROLES.STUDENT],
        message: "{VALUE} is not a valid user role",
      },
      default: USER_ROLES.STUDENT,
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: [
          ACCOUNT_STATUS.ACTIVE,
          ACCOUNT_STATUS.SUSPENDED,
          ACCOUNT_STATUS.DEACTIVATED,
        ],
        message: "{VALUE} is not a valid account status",
      },
      default: ACCOUNT_STATUS.ACTIVE,
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: function () {
        // Elevated roles (Admin, Instructor) default to verified; new student accounts default to unverified
        return this.role === USER_ROLES.ADMIN || this.role === USER_ROLES.INSTRUCTOR;
      },
      index: true,
    },
    emailVerifiedAt: {
      type: Date,
      default: function () {
        return (this.role === USER_ROLES.ADMIN || this.role === USER_ROLES.INSTRUCTOR) ? new Date() : null;
      },
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    avatar: {
      type: String,
      default: "",
    },
    headline: {
      type: String,
      trim: true,
      maxlength: [120, "Headline cannot exceed 120 characters"],
      default: "",
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1000, "Bio cannot exceed 1000 characters"],
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    location: {
      type: String,
      trim: true,
      default: "",
    },
    country: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [10, "Country code cannot exceed 10 characters"],
      default: "",
    },
    targetPreparation: {
      type: String,
      trim: true,
      default: "",
    },
    website: {
      type: String,
      trim: true,
      default: "",
    },
    socialLinks: {
      linkedin: { type: String, default: "" },
      github: { type: String, default: "" },
      twitter: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ role: 1, createdAt: -1 });

const isBcryptHash = (str) =>
  typeof str === "string" && /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(str);

// Pre-save hook to hash password before saving if modified
userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  if (!isBcryptHash(this.password)) {
    this.password = await hashPassword(this.password);
  }
  if (!this.isNew) {
    this.passwordChangedAt = new Date();
  }
});

// Pre-update hook to ensure findOneAndUpdate and updateOne also hash plaintext passwords
userSchema.pre(["findOneAndUpdate", "updateOne"], async function () {
  const update = this.getUpdate();
  if (!update) return;

  if (update.password && !isBcryptHash(update.password)) {
    update.password = await hashPassword(update.password);
    update.passwordChangedAt = new Date();
  }
  if (update.$set && update.$set.password && !isBcryptHash(update.$set.password)) {
    update.$set.password = await hashPassword(update.$set.password);
    update.$set.passwordChangedAt = new Date();
  }
});

// Compare password instance method
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) {
    throw new Error(
      "Password field must be explicitly selected to compare passwords."
    );
  }
  return comparePassword(candidatePassword, this.password);
};

// Verification helper method
userSchema.methods.isVerified = function () {
  return (
    this.isEmailVerified === true ||
    this.role === USER_ROLES.ADMIN ||
    this.role === USER_ROLES.INSTRUCTOR
  );
};

// Safe JSON serialization: NEVER expose password or internal versions
userSchema.methods.toJSON = function () {
  const userObject = this.toObject();
  delete userObject.password;
  delete userObject.__v;
  return userObject;
};

const User = mongoose.model("User", userSchema);

module.exports = User;

