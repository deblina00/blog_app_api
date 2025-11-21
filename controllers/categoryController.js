const Category = require("../models/Category");
const Post = require("../models/Post");
const { validationResult } = require("express-validator");

exports.createCategory = async (req, res) => {
  const { name, description } = req.body;
  if (!name) return res.status(400).json({ message: "Name is required" });
  try {
    let exists = await Category.findOne({ name });
    if (exists)
      return res.status(400).json({ message: "Category already exists" });
    const cat = new Category({ name, description });
    await cat.save();
    res.status(201).json({ message: "Category created", category: cat });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * List all categories along with the total number of posts in each category
 * and the posts for that category. Uses aggregation pipeline. No populate.
 */
exports.listCategoriesWithPosts = async (req, res) => {
  try {
    // aggregate categories, lookup posts, count posts
    const pipeline = [
      {
        $lookup: {
          from: "posts", // collection name in MongoDB
          localField: "_id",
          foreignField: "category",
          as: "posts",
        },
      },
      {
        $addFields: {
          totalPosts: { $size: "$posts" },
        },
      },
      // Optionally shape posts: for each post, fetch title, author info using a nested lookup
      {
        $unwind: {
          path: "$posts",
          preserveNullAndEmptyArrays: true,
        },
      },
      // lookup author details for each post (no populate)
      {
        $lookup: {
          from: "users",
          localField: "posts.author",
          foreignField: "_id",
          as: "posts.authorInfo",
        },
      },
      {
        $unwind: {
          path: "$posts.authorInfo",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $group: {
          _id: "$_id",
          name: { $first: "$name" },
          description: { $first: "$description" },
          createdAt: { $first: "$createdAt" },
          totalPosts: { $first: "$totalPosts" },
          posts: {
            $push: {
              $cond: [
                { $ifNull: ["$posts._id", false] },
                {
                  _id: "$posts._id",
                  title: "$posts.title",
                  tags: "$posts.tags",
                  likesCount: { $size: { $ifNull: ["$posts.likes", []] } },
                  author: {
                    id: "$posts.authorInfo._id",
                    name: "$posts.authorInfo.name",
                    email: "$posts.authorInfo.email",
                  },
                  createdAt: "$posts.createdAt",
                },
                // if no post, push nothing (filter later)
                "$$REMOVE",
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          description: 1,
          createdAt: 1,
          totalPosts: 1,
          posts: 1,
        },
      },
      {
        $sort: { name: 1 },
      },
    ];

    const results = await Category.aggregate(pipeline);
    res.json(results);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
