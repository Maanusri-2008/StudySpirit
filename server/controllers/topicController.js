const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const recalculateUserPlan = require("../utils/recalculatePlan");

const difficulties = new Set(["Easy", "Medium", "Hard"]);
const importances = new Set(["Low", "Medium", "High"]);
const MAX_BULK_TOPICS = 500;

async function requireOwnedSubject(userId, subjectId) {
  if (!mongoose.isValidObjectId(subjectId)) throw httpError(400, "Invalid subject ID.");
  const subject = await Subject.findOne({ _id: subjectId, user: userId }).select("_id");
  if (!subject) throw httpError(404, "Subject not found.");
  return subject;
}

const getTopics = asyncHandler(async (req, res) => {
  const { subject: subjectId } = req.query;
  if (!subjectId) throw httpError(400, "A subject ID is required.");
  await requireOwnedSubject(req.user.id, subjectId);

  const topics = await Topic.find({ user: req.user.id, subject: subjectId })
    .sort({ scheduledDate: 1, createdAt: 1 })
    .lean();
  return res.json({ topics });
});

const createTopic = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const difficulty = body.difficulty ?? "Medium";
  const importance = body.importance ?? "Medium";
  if (!name || name.length > 200) {
    return res.status(400).json({
      message: "Please check the highlighted fields.",
      errors: { name: "Enter a topic name of 200 characters or fewer." },
    });
  }
  if (!difficulties.has(difficulty) || !importances.has(importance)) {
    throw httpError(400, "Choose a valid difficulty and importance.");
  }
  const subject = await requireOwnedSubject(req.user.id, body.subject);
  const topic = await Topic.create({
    user: req.user.id,
    subject: subject._id,
    name,
    difficulty,
    importance,
  });
  const plan = await recalculateUserPlan(req.user.id);
  return res.status(201).json({ topic, warnings: plan.warnings, targets: plan.targets });
});

const createTopicsBulk = asyncHandler(async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (!Array.isArray(body.names) || body.names.some((name) => typeof name !== "string")) {
    throw httpError(400, "Provide topic names as an array of strings.");
  }
  const names = body.names.map((name) => name.trim()).filter(Boolean);
  if (!names.length) throw httpError(400, "Add at least one topic name.");
  if (names.length > MAX_BULK_TOPICS || names.some((name) => name.length > 200)) {
    throw httpError(400, `Add no more than ${MAX_BULK_TOPICS} topic names, each 200 characters or fewer.`);
  }

  const subject = await requireOwnedSubject(req.user.id, body.subject);
  const topics = await Topic.insertMany(
    names.map((name) => ({
      user: req.user.id,
      subject: subject._id,
      name,
      difficulty: "Medium",
      importance: "Medium",
    }))
  );
  const plan = await recalculateUserPlan(req.user.id);
  return res.status(201).json({ topics, warnings: plan.warnings, targets: plan.targets });
});

const updateTopic = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, "Invalid topic ID.");
  const topic = await Topic.findOne({ _id: req.params.id, user: req.user.id });
  if (!topic) throw httpError(404, "Topic not found.");

  const body = req.body && typeof req.body === "object" ? req.body : {};
  let changed = false;
  if (Object.hasOwn(body, "name")) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 200) {
      return res.status(400).json({
        message: "Please check the highlighted fields.",
        errors: { name: "Enter a topic name of 200 characters or fewer." },
      });
    }
    topic.name = name;
    changed = true;
  }
  if (Object.hasOwn(body, "difficulty")) {
    if (!difficulties.has(body.difficulty)) throw httpError(400, "Choose a valid difficulty.");
    topic.difficulty = body.difficulty;
    changed = true;
  }
  if (Object.hasOwn(body, "importance")) {
    if (!importances.has(body.importance)) throw httpError(400, "Choose a valid importance.");
    topic.importance = body.importance;
    changed = true;
  }
  if (Object.hasOwn(body, "subject")) {
    const subject = await requireOwnedSubject(req.user.id, body.subject);
    topic.subject = subject._id;
    changed = true;
  }
  if (Object.hasOwn(body, "done")) {
    if (typeof body.done !== "boolean") throw httpError(400, "Done must be true or false.");
    topic.done = body.done;
    topic.doneAt = body.done ? topic.doneAt || new Date() : null;
    changed = true;
  }
  if (!changed) throw httpError(400, "No topic fields were provided.");

  await topic.save();
  const plan = await recalculateUserPlan(req.user.id);
  return res.json({ topic, warnings: plan.warnings, targets: plan.targets });
});

const toggleTopic = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, "Invalid topic ID.");
  if (typeof req.body?.done !== "boolean") {
    throw httpError(400, "Done must be true or false.");
  }
  const topic = await Topic.findOne({ _id: req.params.id, user: req.user.id });
  if (!topic) throw httpError(404, "Topic not found.");

  topic.done = req.body.done;
  topic.doneAt = req.body.done ? new Date() : null;
  await topic.save();
  return res.json({ topic });
});

const deleteTopic = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, "Invalid topic ID.");
  const topic = await Topic.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!topic) throw httpError(404, "Topic not found.");

  const plan = await recalculateUserPlan(req.user.id);
  return res.json({ message: "Topic deleted.", warnings: plan.warnings, targets: plan.targets });
});

module.exports = { getTopics, createTopic, createTopicsBulk, updateTopic, toggleTopic, deleteTopic };
