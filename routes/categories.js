const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middleware/authMiddleware");
const categoryCtrl = require("../controllers/categoryController");

// create category (protected)
router.post("/", requireAuth, categoryCtrl.createCategory);

// list categories with posts & counts
router.get("/", categoryCtrl.listCategoriesWithPosts);

module.exports = router;
