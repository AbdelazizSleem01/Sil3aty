import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide a name"],
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [50, "Name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Please provide an email"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/,
        "Please provide a valid email address",
      ],
      index: true,
    },
    password: {
      type: String,
      required: [true, "Please provide a password"],
      select: false,
      minlength: [8, "Password must be at least 8 characters"],
    },
    profilePicture: {
      type: String,
      default: "/images/default-avatar.png",
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, "Phone number is too long"],
      default: "",
    },
    governorate: {
      type: String,
      trim: true,
      maxlength: [80, "Governorate is too long"],
      default: "",
    },
    city: {
      type: String,
      trim: true,
      maxlength: [80, "City is too long"],
      default: "",
    },
    address: {
      type: String,
      trim: true,
      maxlength: [250, "Address is too long"],
      default: "",
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [300, "Bio is too long"],
      default: "",
    },
    isAdmin: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["active", "inactive", "suspended", "deleted"],
      default: "active",
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.models.User || mongoose.model("User", userSchema);
