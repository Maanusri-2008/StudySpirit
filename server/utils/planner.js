const MINUTES_PER_TOPIC = {
  Easy: 30,
  Medium: 60,
  Hard: 90,
};

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const DIFFICULTY_RANK = { Hard: 3, Medium: 2, Easy: 1 };
const IMPORTANCE_RANK = { High: 3, Medium: 2, Low: 1 };

function utcDay(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

function subjectId(subject) {
  return String(subject?._id ?? subject?.id ?? subject);
}

function topicSubjectId(topic) {
  return subjectId(topic.subject);
}

function getSubjectDates(subject, today, restDays) {
  const finishBy = utcDay(subject.finishBy);
  if (!finishBy || finishBy < today) return { studyDates: [], revisionDates: [] };

  const availableDates = [];
  for (let day = today.getTime(); day <= finishBy.getTime(); day += DAY_IN_MILLISECONDS) {
    const date = new Date(day);
    if (!restDays.has(date.getUTCDay())) availableDates.push(dateKey(date));
  }

  // Reserve at least the last two working days, or 15% of available days rounded up.
  const revisionDayCount = Math.min(
    availableDates.length,
    Math.max(2, Math.ceil(availableDates.length * 0.15))
  );
  const splitAt = availableDates.length - revisionDayCount;

  return {
    studyDates: availableDates.slice(0, splitAt),
    revisionDates: availableDates.slice(splitAt),
  };
}

/**
 * Builds an in-memory plan without mutating its inputs or writing to storage.
 * Subjects are exam-prioritized, each subject's hardest topics are first, and
 * the day cursor rotates between subjects to keep any one subject from owning
 * every open slot in a study day.
 */
function createStudyPlan({ subjects, topics, dailyHours, restDays = [], today = new Date() }) {
  const start = utcDay(today);
  const restDaySet = new Set(restDays);
  const dailyMinutes = Number(dailyHours) * 60;
  const orderedSubjects = [...subjects].sort((a, b) => {
    const examA = utcDay(a.examDate)?.getTime() ?? Number.POSITIVE_INFINITY;
    const examB = utcDay(b.examDate)?.getTime() ?? Number.POSITIVE_INFINITY;
    return examA - examB || String(a.name).localeCompare(String(b.name));
  });
  const revisionDateMap = new Map();

  // Build each subject's working window and priority queue without changing
  // either the stored subject documents or the caller's topic list.
  const contexts = orderedSubjects.map((subject) => {
    const id = subjectId(subject);
    const { studyDates, revisionDates } = getSubjectDates(subject, start, restDaySet);

    for (const date of revisionDates) {
      if (!revisionDateMap.has(date)) revisionDateMap.set(date, []);
      revisionDateMap.get(date).push({ subjectId: id, subjectName: subject.name });
    }

    const remainingTopics = topics
      .filter((topic) => topicSubjectId(topic) === id && !topic.done)
      .sort((a, b) => {
        const difficultyOrder =
          (DIFFICULTY_RANK[b.difficulty] || 0) - (DIFFICULTY_RANK[a.difficulty] || 0);
        const importanceOrder =
          (IMPORTANCE_RANK[b.importance] || 0) - (IMPORTANCE_RANK[a.importance] || 0);
        return (
          difficultyOrder ||
          importanceOrder ||
          String(a.name).localeCompare(String(b.name))
        );
      });

    return {
      subject,
      id,
      studyDates,
      studyDateSet: new Set(studyDates),
      remainingTopics,
      nextTopic: 0,
    };
  });

  const targets = contexts.map((context) => {
    const topicsLeft = context.remainingTopics.length;
    const days = context.studyDates.length;
    const topicsPerDay = days ? Math.ceil(topicsLeft / days) : 0;
    return {
      subjectId: context.id,
      subjectName: context.subject.name,
      topicsLeft,
      days,
      topicsPerDay,
      target: `${topicsLeft} ${topicsLeft === 1 ? "topic" : "topics"} left, ${days} ${
        days === 1 ? "day" : "days"
      }, ${topicsPerDay} ${topicsPerDay === 1 ? "topic" : "topics"} per day`,
    };
  });

  const studyDateSet = new Set(contexts.flatMap((context) => context.studyDates));
  const studyDates = [...studyDateSet].sort();
  const assignments = [];

  for (const [dayIndex, date] of studyDates.entries()) {
    const eligible = contexts.filter((context) => context.studyDateSet.has(date));
    if (eligible.length === 0 || !Number.isFinite(dailyMinutes) || dailyMinutes <= 0) continue;

    let remainingMinutes = dailyMinutes;
    let cursor = dayIndex % eligible.length;

    // Take one fitting topic from each subject in rotation until this day's
    // available study minutes are exhausted.
    while (remainingMinutes > 0) {
      let chosenIndex = -1;
      for (let offset = 0; offset < eligible.length; offset += 1) {
        const candidateIndex = (cursor + offset) % eligible.length;
        const candidate = eligible[candidateIndex];
        const topic = candidate.remainingTopics[candidate.nextTopic];
        if (topic && MINUTES_PER_TOPIC[topic.difficulty] <= remainingMinutes) {
          chosenIndex = candidateIndex;
          break;
        }
      }

      if (chosenIndex < 0) break;

      const chosen = eligible[chosenIndex];
      const topic = chosen.remainingTopics[chosen.nextTopic];
      const topicId = String(topic._id ?? topic.id);
      assignments.push({ topicId, scheduledDate: date });
      remainingMinutes -= MINUTES_PER_TOPIC[topic.difficulty];
      chosen.nextTopic += 1;
      cursor = (chosenIndex + 1) % eligible.length;
    }
  }

  const assignedTopicIds = new Set(assignments.map((assignment) => assignment.topicId));
  const unscheduledTopics = contexts.flatMap((context) =>
    context.remainingTopics
      .filter((topic) => !assignedTopicIds.has(String(topic._id ?? topic.id)))
      .map((topic) => ({ topicId: String(topic._id ?? topic.id), scheduledDate: null }))
  );
  assignments.push(...unscheduledTopics);

  const overflowCount = unscheduledTopics.length;
  const warnings = overflowCount
    ? {
        count: overflowCount,
        message: `${overflowCount} ${
          overflowCount === 1 ? "topic could" : "topics could"
        } not fit before the finish-by dates.`,
      }
    : null;

  const revisionDays = [...revisionDateMap.entries()]
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .map(([date, subjectsForDate]) => ({ date, subjects: subjectsForDate }));

  return { assignments, targets, revisionDays, overflowCount, warnings };
}

module.exports = {
  createStudyPlan,
  dateKey,
  utcDay,
  MINUTES_PER_TOPIC,
  DIFFICULTY_RANK,
  IMPORTANCE_RANK,
};
