const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const {
  updateProfile,
  changePassword,
  deleteAccount,
} = require("../controllers/profileController");

const router = express.Router();

router.use(authMiddleware);
router.put("/", updateProfile);
router.put("/password", changePassword);
router.delete("/", deleteAccount);

module.exports = router;
