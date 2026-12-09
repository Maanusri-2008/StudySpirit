const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    course: {
      type: String,
      trim: true,
      default: "",
    },
    dailyHours: {
      type: Number,
      required: true,
      min: 0,
    },
    restDays: {
      type: [
        {
          type: Number,
          min: 0,
          max: 6,
          validate: {
            validator: Number.isInteger,
            message: "Rest days must be integers from 0 to 6",
          },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
