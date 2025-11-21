const Post = require("../models/Post");
const Category = require("../models/Category");
const { validationResult } = require("express-validator");

/**
 * Create a post. Author auto-linked from req.user
 * expects: { title, content, category (id), tags (array or comma-separated string) }
 */
exports.createPost = async (req, res) => {
  const { title, content, category, tags } = req.body;
  if (!title || !content || !category)
    return res
      .status(400)
      .json({ message: "title, content and category required" });

  try {
    const cat = await Category.findById(category);
    if (!cat) return res.status(400).json({ message: "Category not found" });

    const tagsArr = Array.isArray(tags)
      ? tags
      : tags
      ? tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const post = new Post({
      title,
      content,
      category,
      tags: tagsArr,
      author: req.user._id,
    });

    await post.save();

    res.status(201).json({ message: "Post created", postId: post._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Edit a post — only author allowed.
 * Allow updating title, content, category, tags.
 */
exports.editPost = async (req, res) => {
  const postId = req.params.id;
  const { title, content, category, tags } = req.body;
  try {
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });
    if (post.author.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" });

    if (category) {
      const cat = await Category.findById(category);
      if (!cat) return res.status(400).json({ message: "Category not found" });
      post.category = category;
    }
    if (title) post.title = title;
    if (content) post.content = content;
    if (tags)
      post.tags = Array.isArray(tags)
        ? tags
        : tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);
    post.updatedAt = new Date();

    await post.save();
    res.json({ message: "Post updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deletePost = async (req, res) => {
  const postId = req.params.id;
  try {
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });
    if (post.author.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" });

    await Post.deleteOne({ _id: postId });
    res.json({ message: "Post deleted" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * List posts sorted by number of likes (descending). Use aggregation pipeline and no populate.
 * Returns posts with likesCount and limited author info.
 */
exports.listPostsByLikes = async (req, res) => {
  try {
    const pipeline = [
      {
        $addFields: {
          likesCount: { $size: { $ifNull: ["$likes", []] } },
        },
      },
      // lookup category info
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryInfo",
        },
      },
      {
        $unwind: {
          path: "$categoryInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      // lookup author basic info
      {
        $lookup: {
          from: "users",
          localField: "author",
          foreignField: "_id",
          as: "authorInfo",
        },
      },
      {
        $unwind: {
          path: "$authorInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          title: 1,
          content: 1,
          tags: 1,
          likesCount: 1,
          createdAt: 1,
          updatedAt: 1,
          category: {
            id: "$categoryInfo._id",
            name: "$categoryInfo.name",
          },
          author: {
            id: "$authorInfo._id",
            name: "$authorInfo.name",
            email: "$authorInfo.email",
          },
        },
      },
      {
        $sort: { likesCount: -1, createdAt: -1 },
      },
    ];

    const posts = await Post.aggregate(pipeline);
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Additional convenience: get single post by id using aggregation (no populate)
 */
exports.getPostById = async (req, res) => {
  const postId = req.params.id;
  try {
    const pipeline = [
      { $match: { _id: require("mongoose").Types.ObjectId(postId) } },
      {
        $addFields: {
          likesCount: { $size: { $ifNull: ["$likes", []] } },
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "categoryInfo",
        },
      },
      { $unwind: { path: "$categoryInfo", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "author",
          foreignField: "_id",
          as: "authorInfo",
        },
      },
      { $unwind: { path: "$authorInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          title: 1,
          content: 1,
          tags: 1,
          likesCount: 1,
          createdAt: 1,
          updatedAt: 1,
          category: { id: "$categoryInfo._id", name: "$categoryInfo.name" },
          author: {
            id: "$authorInfo._id",
            name: "$authorInfo.name",
            email: "$authorInfo.email",
          },
        },
      },
    ];

    const results = await Post.aggregate(pipeline);
    if (!results || results.length === 0)
      return res.status(404).json({ message: "Post not found" });
    res.json(results[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Simple like/unlike toggle for posts.
 */
exports.toggleLike = async (req, res) => {
  const postId = req.params.id;
  try {
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const userId = req.user._id;
    const idx = post.likes.findIndex(
      (id) => id.toString() === userId.toString()
    );
    if (idx === -1) {
      post.likes.push(userId);
      await post.save();
      return res.json({ message: "Liked" });
    } else {
      post.likes.splice(idx, 1);
      await post.save();
      return res.json({ message: "Unliked" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
