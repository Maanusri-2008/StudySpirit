const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { getRevision } = require("../controllers/revisionController");

const router = express.Router();

router.use(authMiddleware);
router.get("/", getRevision);

module.exports = router;
