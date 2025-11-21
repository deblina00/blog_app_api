const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/authMiddleware");
const upload = require("../middleware/upload");
const userCtrl = require("../controllers/userController");

// get profile
router.get("/me", requireAuth, userCtrl.getProfile);

// update profile (multipart; profilePicture optional)
router.put(
  "/me",
  requireAuth,
  upload.single("profilePicture"),
  userCtrl.updateProfile
);

module.exports = router;
