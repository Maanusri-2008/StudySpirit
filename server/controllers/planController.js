const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const recalculateUserPlan = require("../utils/recalculatePlan");
const { createStudyPlan, dateKey, utcDay } = require("../utils/planner");

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_RANGE_DAYS = 120;
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

function parseDate(value, field) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) {
    throw httpError(400, `${field} must use YYYY-MM-DD format.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || dateKey(date) !== value) {
    throw httpError(400, `${field} must be a valid date.`);
  }
  return date;
}

const recalculatePlan = asyncHandler(async (req, res) => {
  const plan = await recalculateUserPlan(req.user.id);
  return res.json({
    targets: plan.targets,
    revisionDays: plan.revisionDays,
    overflowCount: plan.overflowCount,
    warnings: plan.warnings,
  });
});

const getPlan = asyncHandler(async (req, res) => {
  const from = parseDate(req.query.from, "from");
  const to = parseDate(req.query.to, "to");
  if (to < from) throw httpError(400, "to must be on or after from.");
  const rangeDays = Math.floor((to.getTime() - from.getTime()) / DAY_IN_MILLISECONDS) + 1;
  if (rangeDays > MAX_RANGE_DAYS) {
    throw httpError(400, `Plan ranges cannot exceed ${MAX_RANGE_DAYS} days.`);
  }

  const [user, subjects, allTopics, scheduledTopics] = await Promise.all([
    User.findById(req.user.id).select("dailyHours restDays"),
    Subject.find({ user: req.user.id }).select("name color examDate finishBy").lean(),
    Topic.find({ user: req.user.id }).lean(),
    Topic.find({
      user: req.user.id,
      scheduledDate: { $gte: from, $lt: new Date(to.getTime() + DAY_IN_MILLISECONDS) },
    })
      .populate("subject", "name color")
      .sort({ scheduledDate: 1, createdAt: 1 })
      .lean(),
  ]);
  if (!user) throw httpError(401, "This account is no longer available.");

  const plan = createStudyPlan({
    subjects,
    topics: allTopics,
    dailyHours: user.dailyHours,
    restDays: user.restDays || [],
  });
  const topicsByDate = new Map();
  for (const topic of scheduledTopics) {
    const key = dateKey(utcDay(topic.scheduledDate));
    if (!topicsByDate.has(key)) topicsByDate.set(key, []);
    topicsByDate.get(key).push({
      id: topic._id.toString(),
      name: topic.name,
      difficulty: topic.difficulty,
      importance: topic.importance,
      done: topic.done,
      subject: topic.subject
        ? {
            id: topic.subject._id.toString(),
            name: topic.subject.name,
            color: topic.subject.color,
          }
        : null,
    });
  }

  const revisionByDate = new Map(plan.revisionDays.map((day) => [day.date, day.subjects]));
  const days = [];
  for (let day = from.getTime(); day <= to.getTime(); day += DAY_IN_MILLISECONDS) {
    const date = new Date(day);
    const key = dateKey(date);
    const revisionSubjects = revisionByDate.get(key) || [];
    days.push({
      date: key,
      isRestDay: (user.restDays || []).includes(date.getUTCDay()),
      isRevisionDay: revisionSubjects.length > 0,
      revisionSubjects,
      topics: topicsByDate.get(key) || [],
    });
  }

  return res.json({
    from: req.query.from,
    to: req.query.to,
    days,
    targets: plan.targets,
    overflowCount: plan.overflowCount,
    warnings: plan.warnings,
  });
});

module.exports = { getPlan, recalculatePlan };
