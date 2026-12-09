const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const httpError = require("../utils/httpError");
const calculateStreak = require("../utils/streak");
const { MINUTES_PER_TOPIC } = require("../utils/planner");

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

function utcDay(value) {
  const date = value instanceof Date ? value : new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function dateKey(value) {
  return utcDay(value).toISOString().slice(0, 10);
}

function toDashboardTopic(topic) {
  return {
    id: String(topic._id),
    name: topic.name,
    difficulty: topic.difficulty,
    done: topic.done,
    estimatedMinutes: MINUTES_PER_TOPIC[topic.difficulty],
    scheduledDate: dateKey(topic.scheduledDate),
    subject: topic.subject
      ? {
          id: String(topic.subject._id),
          name: topic.subject.name,
          color: topic.subject.color,
        }
      : null,
  };
}

const getDashboard = asyncHandler(async (req, res) => {
  const today = utcDay(new Date());
  const tomorrow = new Date(today.getTime() + DAY_IN_MILLISECONDS);
  const [user, subjects, topics, todayTopics, overdueTopics, completions] = await Promise.all([
    User.findById(req.user.id).select("name"),
    Subject.find({ user: req.user.id }).select("name color examDate").lean(),
    Topic.find({ user: req.user.id }).select("subject done").lean(),
    Topic.find({
      user: req.user.id,
      scheduledDate: { $gte: today, $lt: tomorrow },
    })
      .populate("subject", "name color")
      .sort({ createdAt: 1 })
      .lean(),
    Topic.find({
      user: req.user.id,
      done: { $ne: true },
      scheduledDate: { $lt: today },
    })
      .populate("subject", "name color")
      .sort({ scheduledDate: 1, createdAt: 1 })
      .lean(),
    Topic.find({ user: req.user.id, doneAt: { $ne: null } }).select("doneAt").lean(),
  ]);
  if (!user) throw httpError(401, "This account is no longer available.");

  const upcomingExams = subjects
    .map((subject) => subject.examDate && utcDay(subject.examDate))
    .filter((date) => date && date >= today)
    .sort((a, b) => a - b);
  const daysToNearestExam = upcomingExams.length
    ? Math.floor((upcomingExams[0] - today) / DAY_IN_MILLISECONDS)
    : null;

  const subjectCounts = new Map();
  for (const subject of subjects) {
    subjectCounts.set(String(subject._id), {
      subjectId: String(subject._id),
      subjectName: subject.name,
      color: subject.color,
      doneTopics: 0,
      totalTopics: 0,
    });
  }
  let doneTopics = 0;
  for (const topic of topics) {
    const count = subjectCounts.get(String(topic.subject));
    if (count) {
      count.totalTopics += 1;
      if (topic.done) count.doneTopics += 1;
    }
    if (topic.done) doneTopics += 1;
  }

  return res.json({
    greeting: user.name,
    daysToNearestExam,
    streak: calculateStreak(completions.map(({ doneAt }) => doneAt), today),
    todayTopics: todayTopics.map(toDashboardTopic),
    overdueTopics: overdueTopics.map(toDashboardTopic),
    overallProgress: topics.length ? Math.round((doneTopics / topics.length) * 100) : 0,
    subjectProgress: [...subjectCounts.values()].map((subject) => ({
      ...subject,
      progress: subject.totalTopics
        ? Math.round((subject.doneTopics / subject.totalTopics) * 100)
        : 0,
    })),
  });
});

module.exports = { getDashboard };
