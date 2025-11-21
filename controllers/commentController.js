const Comment = require("../models/Comment");
const Post = require("../models/Post");

exports.addComment = async (req, res) => {
  const { postId } = req.params;
  const { content } = req.body;
  if (!content) return res.status(400).json({ message: "Content required" });

  try {
    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const comment = new Comment({
      post: postId,
      author: req.user._id,
      content,
    });
    await comment.save();
    res.status(201).json({ message: "Comment added", commentId: comment._id });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.listCommentsForPost = async (req, res) => {
  const { postId } = req.params;
  try {
    // Use aggregation to fetch comment with author info (no populate)
    const pipeline = [
      { $match: { post: require("mongoose").Types.ObjectId(postId) } },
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
          _id: 1,
          content: 1,
          createdAt: 1,
          author: {
            id: "$authorInfo._id",
            name: "$authorInfo.name",
            email: "$authorInfo.email",
          },
        },
      },
      { $sort: { createdAt: -1 } },
    ];

    const comments = await Comment.aggregate(pipeline);
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
