const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

function utcDay(value) {
  if (value === null || value === undefined || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function calculateStreak(doneAtDates, today = new Date()) {
  const todayKey = utcDay(today);
  if (todayKey === null) return 0;

  const completedDays = new Set(
    doneAtDates.map(utcDay).filter((day) => day !== null)
  );
  let day = completedDays.has(todayKey) ? todayKey : todayKey - DAY_IN_MILLISECONDS;
  if (!completedDays.has(day)) return 0;

  let streak = 0;
  while (completedDays.has(day)) {
    streak += 1;
    day -= DAY_IN_MILLISECONDS;
  }
  return streak;
}

module.exports = calculateStreak;
