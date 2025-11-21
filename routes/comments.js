const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/authMiddleware");
const commentCtrl = require("../controllers/commentController");

// add comment
router.post("/:postId", requireAuth, commentCtrl.addComment);

// list comments for post
router.get("/:postId", commentCtrl.listCommentsForPost);

module.exports = router;
