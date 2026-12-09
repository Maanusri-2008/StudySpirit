const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  getTopics,
  createTopic,
  createTopicsBulk,
  updateTopic,
  toggleTopic,
  deleteTopic,
} = require("../controllers/topicController");

const router = express.Router();

router.use(authMiddleware);
router.post("/bulk", createTopicsBulk);
router.get("/", getTopics);
router.post("/", createTopic);
router.patch("/:id/toggle", toggleTopic);
router.put("/:id", updateTopic);
router.delete("/:id", deleteTopic);

module.exports = router;
