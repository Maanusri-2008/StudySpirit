const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const recalculateUserPlan = require("../utils/recalculatePlan");

const colorPattern = /^#[\da-f]{6}$/i;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function readDate(value, field, errors, required = false) {
  if (value === undefined) {
    if (required) errors[field] = "Choose a finish-by date.";
    return undefined;
  }
  if (value === null || value === "") {
    if (required) errors[field] = "Choose a finish-by date.";
    return null;
  }
  if (typeof value !== "string" || !datePattern.test(value)) {
    errors[field] = "Enter a valid date.";
    return null;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    errors[field] = "Enter a valid date.";
    return null;
  }
  return date;
}

function validateSubject(body, partial = false) {
  const errors = {};
  const updates = {};

  if (!partial || Object.hasOwn(body, "name")) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) errors.name = "Enter a subject name.";
    else if (name.length > 100) errors.name = "Subject name must be 100 characters or fewer.";
    else updates.name = name;
  }

  if (!partial || Object.hasOwn(body, "color")) {
    if (typeof body.color !== "string" || !colorPattern.test(body.color)) {
      errors.color = "Choose a valid six-digit hex color.";
    } else {
      updates.color = body.color;
    }
  }

  if (!partial || Object.hasOwn(body, "examDate")) {
    const examDate = readDate(body.examDate, "examDate", errors);
    if (examDate !== undefined) updates.examDate = examDate;
  }

  if (!partial || Object.hasOwn(body, "finishBy")) {
    const finishBy = readDate(body.finishBy, "finishBy", errors, !partial);
    if (finishBy !== undefined) updates.finishBy = finishBy;
  }

  return { errors, updates };
}

const getSubjects = asyncHandler(async (req, res) => {
  const [subjects, topics] = await Promise.all([
    Subject.find({ user: req.user.id }).sort({ examDate: 1, finishBy: 1, name: 1 }).lean(),
    Topic.find({ user: req.user.id }).select("subject done").lean(),
  ]);
  const counts = new Map();
  for (const topic of topics) {
    const id = String(topic.subject);
    const current = counts.get(id) || { topicCount: 0, topicsLeft: 0 };
    current.topicCount += 1;
    if (!topic.done) current.topicsLeft += 1;
    counts.set(id, current);
  }

  return res.json({
    subjects: subjects.map((subject) => ({
      ...subject,
      ...(counts.get(String(subject._id)) || { topicCount: 0, topicsLeft: 0 }),
    })),
  });
});

const createSubject = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { errors, updates } = validateSubject(body);
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: "Please check the highlighted fields.", errors });
  }

  const subject = await Subject.create({ ...updates, user: req.user.id });
  const plan = await recalculateUserPlan(req.user.id);
  return res.status(201).json({ subject, targets: plan.targets, warnings: plan.warnings });
});

const updateSubject = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, "Invalid subject ID.");
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { errors, updates } = validateSubject(body, true);
  if (Object.keys(errors).length) {
    return res.status(400).json({ message: "Please check the highlighted fields.", errors });
  }
  if (!Object.keys(updates).length) throw httpError(400, "No subject fields were provided.");

  const subject = await Subject.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!subject) throw httpError(404, "Subject not found.");

  const plan = await recalculateUserPlan(req.user.id);
  return res.json({ subject, targets: plan.targets, warnings: plan.warnings });
});

const deleteSubject = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, "Invalid subject ID.");

  const subject = await Subject.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!subject) throw httpError(404, "Subject not found.");

  await Topic.deleteMany({ user: req.user.id, subject: subject._id });
  const plan = await recalculateUserPlan(req.user.id);
  return res.json({ message: "Subject and its topics deleted.", warnings: plan.warnings });
});

module.exports = { getSubjects, createSubject, updateSubject, deleteSubject };
