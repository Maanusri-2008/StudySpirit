const assert = require("node:assert/strict");
const { test } = require("node:test");
const calculateStreak = require("../utils/streak");

const today = new Date("2026-12-09T00:00:00.000Z");

test("streak counts consecutive completed days through today", () => {
  assert.equal(
    calculateStreak(
      [
        "2026-12-09T18:00:00.000Z",
        "2026-12-08T09:00:00.000Z",
        "2026-12-07T14:00:00.000Z",
      ],
      today
    ),
    3
  );
});

test("streak continues through yesterday when there is no completion today", () => {
  assert.equal(
    calculateStreak(["2026-12-08T09:00:00.000Z", "2026-12-07T14:00:00.000Z"], today),
    2
  );
});

test("streak ends at the first missing day and is zero after a longer gap", () => {
  assert.equal(
    calculateStreak(["2026-12-09T18:00:00.000Z", "2026-12-07T14:00:00.000Z"], today),
    1
  );
  assert.equal(calculateStreak(["2026-12-06T14:00:00.000Z"], today), 0);
});

test("streak ignores empty or invalid completion timestamps", () => {
  assert.equal(
    calculateStreak([null, "", "not-a-date", "2026-12-08T14:00:00.000Z"], today),
    1
  );
});
