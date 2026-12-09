const mongoose = require("mongoose");
const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const createRevisionList = require("../utils/revision");

const getRevision = asyncHandler(async (req, res) => {
  const subjectId = req.query.subject;
  const hours = typeof req.query.hours === "string" ? Number(req.query.hours) : Number.NaN;
  if (typeof subjectId !== "string" || !subjectId) {
    throw httpError(400, "A subject ID is required.");
  }
  if (!mongoose.isValidObjectId(subjectId)) throw httpError(400, "Invalid subject ID.");
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 24) {
    throw httpError(400, "Hours must be between 0.5 and 24.");
  }

  const subject = await Subject.findOne({ _id: subjectId, user: req.user.id }).select("_id");
  if (!subject) throw httpError(404, "Subject not found.");

  const topics = await Topic.find({
    user: req.user.id,
    subject: subject._id,
    done: { $ne: true },
  }).lean();
  return res.json(createRevisionList(topics, hours));
});

module.exports = { getRevision };
