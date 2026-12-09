const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createStudyPlan } = require("../utils/planner");

function subject(finishBy = "2026-01-12") {
  return {
    _id: "subject-1",
    name: "Biology",
    examDate: "2026-01-20",
    finishBy,
  };
}

function topic(id, difficulty = "Medium", subjectId = "subject-1") {
  return {
    _id: id,
    subject: subjectId,
    difficulty,
    importance: "Medium",
    done: false,
  };
}

test("planner skips the user's rest days", () => {
  const plan = createStudyPlan({
    subjects: [subject("2026-01-09")],
    topics: [topic("one"), topic("two"), topic("three")],
    dailyHours: 1,
    restDays: [1],
    today: new Date("2026-01-05T00:00:00.000Z"),
  });

  assert.deepEqual(
    plan.assignments.filter((assignment) => assignment.scheduledDate).map((assignment) => assignment.scheduledDate),
    ["2026-01-06", "2026-01-07"]
  );
  assert.equal(plan.overflowCount, 1);
});

test("planner reserves revision days at the end of the available calendar", () => {
  const plan = createStudyPlan({
    subjects: [subject("2026-01-14")],
    topics: [topic("one")],
    dailyHours: 1,
    restDays: [0],
    today: new Date("2026-01-05T00:00:00.000Z"),
  });

  assert.deepEqual(
    plan.revisionDays.map((day) => day.date),
    ["2026-01-13", "2026-01-14"]
  );
  assert.equal(plan.assignments[0].scheduledDate, "2026-01-05");
});

test("planner reports topics that exceed the days and hours available", () => {
  const plan = createStudyPlan({
    subjects: [subject("2026-01-07")],
    topics: [topic("one"), topic("two"), topic("three")],
    dailyHours: 1,
    restDays: [],
    today: new Date("2026-01-05T00:00:00.000Z"),
  });

  assert.equal(plan.overflowCount, 2);
  assert.equal(plan.warnings.count, 2);
  assert.equal(plan.assignments.filter((assignment) => assignment.scheduledDate).length, 1);
  assert.match(plan.warnings.message, /2 topics could not fit/);
});

test("planner prioritizes harder topics and rotates between subjects", () => {
  const secondSubject = {
    _id: "subject-2",
    name: "History",
    examDate: "2026-01-21",
    finishBy: "2026-01-12",
  };
  const plan = createStudyPlan({
    subjects: [secondSubject, subject()],
    topics: [
      topic("biology-easy", "Easy"),
      topic("biology-hard", "Hard"),
      topic("history-hard", "Hard", "subject-2"),
    ],
    dailyHours: 1.5,
    restDays: [],
    today: new Date("2026-01-05T00:00:00.000Z"),
  });

  const assignments = new Map(plan.assignments.map(({ topicId, scheduledDate }) => [topicId, scheduledDate]));
  assert.ok(assignments.get("biology-hard") < assignments.get("biology-easy"));
  assert.notEqual(assignments.get("biology-hard"), assignments.get("history-hard"));
});
