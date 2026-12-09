const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const recalculateUserPlan = require("../utils/recalculatePlan");
const { publicUser } = require("./authController");

const DAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function readDailyHours(value) {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim()) return Number(value);
  return Number.NaN;
}

function validateProfile(body) {
  const errors = {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const course = typeof body.course === "string" ? body.course.trim() : "";
  const dailyHours = readDailyHours(body.dailyHours);
  const restDays = body.restDays;

  if (!name) errors.name = "Enter your name.";
  else if (name.length > 80) errors.name = "Name must be 80 characters or fewer.";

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
    errors.restDays = `Choose each rest day once (${DAY_LABELS.join(", ")}).`;
  }

  return { errors, updates: { name, course, dailyHours, restDays } };
}

const updateProfile = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { errors, updates } = validateProfile(body);
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: "Please check the highlighted fields.", errors });
  }

  const user = await User.findById(req.user.id);
  if (!user) throw httpError(401, "This account is no longer available.");

  user.name = updates.name;
  user.course = updates.course;
  user.dailyHours = updates.dailyHours;
  user.restDays = updates.restDays;
  await user.save();

  const plan = await recalculateUserPlan(req.user.id);
  return res.json({
    user: publicUser(user),
    targets: plan.targets,
    warnings: plan.warnings,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const errors = {};
  if (!currentPassword) errors.currentPassword = "Enter your current password.";
  if (newPassword.length < 6) errors.newPassword = "Use at least 6 characters.";
  else if (newPassword.length > 128) errors.newPassword = "Password must be 128 characters or fewer.";
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: "Please check the highlighted fields.", errors });
  }

  const user = await User.findById(req.user.id);
  if (!user) throw httpError(401, "This account is no longer available.");
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw httpError(401, "Your current password is incorrect.");
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();
  return res.json({ message: "Password updated." });
});

const deleteAccount = asyncHandler(async (req, res) => {
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!password) throw httpError(400, "Enter your password to delete your account.");

  const user = await User.findById(req.user.id);
  if (!user) throw httpError(401, "This account is no longer available.");
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw httpError(401, "The password is incorrect.");
  }

  await Topic.deleteMany({ user: user._id });
  await Subject.deleteMany({ user: user._id });
  await user.deleteOne();
  return res.json({ message: "Account deleted." });
});

module.exports = { updateProfile, changePassword, deleteAccount };
