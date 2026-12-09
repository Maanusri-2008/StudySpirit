const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const asyncHandler = require("../utils/asyncHandler");
const calculateStreak = require("../utils/streak");

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const WEEK_COUNT = 6;

function utcDay(value) {
  const date = value instanceof Date ? value : new Date(value);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function dateKey(day) {
  return new Date(day).toISOString().slice(0, 10);
}

function getWeeklyCounts(doneAtDates, today) {
  const currentMonday = utcDay(today);
  const mondayOffset = (new Date(currentMonday).getUTCDay() + 6) % 7;
  const firstMonday = currentMonday - (mondayOffset + (WEEK_COUNT - 1) * 7) * DAY_IN_MILLISECONDS;
  const weeks = Array.from({ length: WEEK_COUNT }, (_, index) => {
    const weekStart = firstMonday + index * 7 * DAY_IN_MILLISECONDS;
    return {
      weekStart: dateKey(weekStart),
      label: new Intl.DateTimeFormat("en", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
      }).format(new Date(weekStart)),
      count: 0,
    };
  });

  for (const doneAt of doneAtDates) {
    const completedDay = utcDay(doneAt);
    const weekIndex = Math.floor((completedDay - firstMonday) / (7 * DAY_IN_MILLISECONDS));
    if (weekIndex >= 0 && weekIndex < WEEK_COUNT) weeks[weekIndex].count += 1;
  }
  return weeks;
}

const getProgress = asyncHandler(async (req, res) => {
  const today = new Date();
  const monthStart = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1);
  const nextMonthStart = Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1);
  const [subjects, topics] = await Promise.all([
    Subject.find({ user: req.user.id }).select("name color").sort({ name: 1 }).lean(),
    Topic.find({ user: req.user.id })
      .select("name subject done difficulty doneAt")
      .populate("subject", "name color")
      .lean(),
  ]);
  const doneAtDates = topics.filter((topic) => topic.doneAt).map(({ doneAt }) => doneAt);
  const doneTopics = topics.filter((topic) => topic.done).length;
  const subjectStats = new Map(
    subjects.map((subject) => [
      String(subject._id),
      {
        id: String(subject._id),
        name: subject.name,
        color: subject.color,
        done: 0,
        total: 0,
      },
    ])
  );

  for (const topic of topics) {
    const subject = topic.subject && subjectStats.get(String(topic.subject._id));
    if (!subject) continue;
    subject.total += 1;
    if (topic.done) subject.done += 1;
  }

  const studiedDays = [...new Set(
    doneAtDates
      .map(utcDay)
      .filter((day) => day >= monthStart && day < nextMonthStart)
      .map(dateKey)
  )].sort();

  return res.json({
    totalDone: doneTopics,
    streak: calculateStreak(doneAtDates, today),
    overallPercent: topics.length ? Math.round((doneTopics / topics.length) * 100) : 0,
    weakTopics: topics
      .filter((topic) => topic.difficulty === "Hard" && !topic.done)
      .map((topic) => ({
        id: String(topic._id),
        name: topic.name,
        difficulty: topic.difficulty,
        subject: topic.subject
          ? {
              id: String(topic.subject._id),
              name: topic.subject.name,
              color: topic.subject.color,
            }
          : null,
      })),
    subjectCompletion: [...subjectStats.values()].map((subject) => ({
      id: subject.id,
      name: subject.name,
      color: subject.color,
      percent: subject.total ? Math.round((subject.done / subject.total) * 100) : 0,
    })),
    weeklyCounts: getWeeklyCounts(doneAtDates, today),
    studiedDays,
  });
});

module.exports = { getProgress };
