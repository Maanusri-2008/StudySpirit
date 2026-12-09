const assert = require("node:assert/strict");
const { test } = require("node:test");
const createRevisionList = require("../utils/revision");

function topic(id, importance, difficulty) {
  return { _id: id, name: id, importance, difficulty };
}

test("revision list sorts by importance then difficulty and fits the available time", () => {
  const result = createRevisionList(
    [
      topic("low-easy", "Low", "Easy"),
      topic("high-easy", "High", "Easy"),
      topic("medium-hard", "Medium", "Hard"),
      topic("high-hard", "High", "Hard"),
      topic("high-medium", "High", "Medium"),
      topic("low-hard", "Low", "Hard"),
    ],
    3
  );

  assert.deepEqual(
    result.topics.map(({ id }) => id),
    ["high-hard", "high-medium", "high-easy"]
  );
  assert.equal(result.totalMinutes, 180);
  assert.equal(result.fitCount, 3);
  assert.equal(result.totalUnfinished, 6);
});

test("revision list skips a topic that cannot fit to use remaining time", () => {
  const result = createRevisionList(
    [
      topic("high-hard", "High", "Hard"),
      topic("medium-easy", "Medium", "Easy"),
    ],
    1
  );

  assert.deepEqual(result.topics.map(({ id }) => id), ["medium-easy"]);
  assert.equal(result.totalMinutes, 30);
});
