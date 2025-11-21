const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/authMiddleware");
const postCtrl = require("../controllers/postController");

// create post
router.post("/", requireAuth, postCtrl.createPost);

// edit post
router.put("/:id", requireAuth, postCtrl.editPost);

// delete post
router.delete("/:id", requireAuth, postCtrl.deletePost);

// get post
router.get("/:id", postCtrl.getPostById);

// list posts sorted by likes
router.get("/", postCtrl.listPostsByLikes);

// like/unlike
router.post("/:id/like", requireAuth, postCtrl.toggleLike);

module.exports = router;
