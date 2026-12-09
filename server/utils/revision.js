const { MINUTES_PER_TOPIC, DIFFICULTY_RANK, IMPORTANCE_RANK } = require("./planner");

function createRevisionList(topics, hours) {
  const orderedTopics = [...topics].sort((a, b) => {
    const importanceOrder =
      (IMPORTANCE_RANK[b.importance] || 0) - (IMPORTANCE_RANK[a.importance] || 0);
    const difficultyOrder =
      (DIFFICULTY_RANK[b.difficulty] || 0) - (DIFFICULTY_RANK[a.difficulty] || 0);
    return importanceOrder || difficultyOrder || String(a.name).localeCompare(String(b.name));
  });

  const timeLimit = hours * 60;
  let totalMinutes = 0;
  const selectedTopics = [];

  for (const topic of orderedTopics) {
    const estimatedMinutes = MINUTES_PER_TOPIC[topic.difficulty];
    if (totalMinutes + estimatedMinutes > timeLimit) continue;

    totalMinutes += estimatedMinutes;
    selectedTopics.push({
      id: String(topic._id),
      name: topic.name,
      importance: topic.importance,
      difficulty: topic.difficulty,
      estimatedMinutes,
    });
  }

  return {
    topics: selectedTopics,
    totalMinutes,
    fitCount: selectedTopics.length,
    totalUnfinished: topics.length,
  };
}

module.exports = createRevisionList;
