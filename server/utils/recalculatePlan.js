const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const User = require("../models/User");
const httpError = require("./httpError");
const { createStudyPlan } = require("./planner");

async function recalculateUserPlan(userId) {
  const [user, subjects, topics] = await Promise.all([
    User.findById(userId).select("dailyHours restDays"),
    Subject.find({ user: userId }).lean(),
    Topic.find({ user: userId }).lean(),
  ]);

  if (!user) throw httpError(401, "This account is no longer available.");

  const plan = createStudyPlan({
    subjects,
    topics,
    dailyHours: user.dailyHours,
    restDays: user.restDays || [],
  });

  if (plan.assignments.length > 0) {
    await Topic.bulkWrite(
      plan.assignments.map(({ topicId, scheduledDate }) => ({
        updateOne: {
            filter: { _id: topicId, user: userId, done: { $ne: true } },
          update: { $set: { scheduledDate } },
        },
      }))
    );
  }

  return plan;
}

module.exports = recalculateUserPlan;
