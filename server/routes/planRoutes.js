const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { getPlan, recalculatePlan } = require("../controllers/planController");

const router = express.Router();

router.use(authMiddleware);
router.post("/recalculate", recalculatePlan);
router.get("/", getPlan);

module.exports = router;
