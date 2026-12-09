const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const restDayLabels = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    course: user.course,
    dailyHours: user.dailyHours,
    restDays: user.restDays,
  };
}

function createToken(user) {
  return jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

const register = asyncHandler(async (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const course = typeof body.course === "string" ? body.course.trim() : "";
    const dailyHours =
      typeof body.dailyHours === "number"
        ? body.dailyHours
        : typeof body.dailyHours === "string" && body.dailyHours.trim()
          ? Number(body.dailyHours)
          : Number.NaN;
    const restDays = body.restDays;
    const errors = {};

    if (!name) errors.name = "Enter your name.";
    else if (name.length > 80) errors.name = "Name must be 80 characters or fewer.";

    if (!email) errors.email = "Enter your email address.";
    else if (email.length > 254 || !emailPattern.test(email)) {
      errors.email = "Enter a valid email address.";
    }

    if (password.length < 8) errors.password = "Use at least 8 characters.";
    else if (password.length > 128) errors.password = "Password must be 128 characters or fewer.";

    if (!course) errors.course = "Enter your course.";
    else if (course.length > 100) errors.course = "Course must be 100 characters or fewer.";

    if (!Number.isFinite(dailyHours) || dailyHours <= 0 || dailyHours > 24) {
      errors.dailyHours = "Choose study hours greater than 0 and no more than 24.";
    }

    if (!Array.isArray(restDays)) {
      errors.restDays = "Choose rest days or leave them all unselected.";
    } else if (
      restDays.length > 7 ||
      restDays.some((day) => !Number.isInteger(day) || day < 0 || day > 6) ||
      new Set(restDays).size !== restDays.length
    ) {
      errors.restDays = `Choose each rest day once (${restDayLabels.join(", ")}).`;
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please check the highlighted fields.", errors });
    }

    const existingUser = await User.findOne({ email }).select("_id");
    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists.",
        errors: { email: "This email is already registered." },
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let user;
    try {
      user = await User.create({
        name,
        email,
        passwordHash,
        course,
        dailyHours,
        restDays,
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          message: "An account with this email already exists.",
          errors: { email: "This email is already registered." },
        });
      }
      throw error;
    }

    return res.status(201).json({ token: createToken(user), user: publicUser(user) });
});

const login = asyncHandler(async (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const errors = {};

    if (!email) errors.email = "Enter your email address.";
    else if (email.length > 254 || !emailPattern.test(email)) {
      errors.email = "Enter a valid email address.";
    }
    if (!password) errors.password = "Enter your password.";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please check the highlighted fields.", errors });
    }

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }

    return res.status(200).json({ token: createToken(user), user: publicUser(user) });
});

const getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select("name email course dailyHours restDays");
    if (!user) {
      return res.status(401).json({ message: "This account is no longer available." });
    }

    return res.status(200).json({ user: publicUser(user) });
});

module.exports = { register, login, getMe, publicUser };
