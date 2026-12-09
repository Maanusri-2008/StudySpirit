const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { getProgress } = require("../controllers/progressController");

const router = express.Router();

router.use(authMiddleware);
router.get("/", getProgress);

module.exports = router;
