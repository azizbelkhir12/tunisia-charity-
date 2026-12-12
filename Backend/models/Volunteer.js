const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const volunteerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  lastName: { type: String, required: true },
  age: { type: Number, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false }, // Exclude password from queries by default
  phone: { type: String, required: true },
  address: { type: String, required: true },
  gouvernorat: { type: String, required: true },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  photoUrl: { type: String },
  role: { type: String, default: "volunteer" },
  joinedAt: { type: Date, default: Date.now },
  notifications: {
    type: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Notification",
      },
    ],
    default: [],
  },

  readNotifications: {
    type: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Notification",
      },
    ],
    default: [],
  },
});

// Hash password only when it changes (supports pre-hashed passwords from OTP flow)
volunteerSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    if (typeof this.password === "string" && this.password.startsWith("$2")) {
      return next();
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (error) {
    return next(error);
  }
});

module.exports = mongoose.model("Volunteer", volunteerSchema);
