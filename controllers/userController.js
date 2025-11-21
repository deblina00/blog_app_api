const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { validationResult } = require("express-validator");
const path = require("path");

exports.getProfile = async (req, res) => {
  // req.user set by auth middleware
  const user = req.user;
  res.json({
    id: user._id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    profilePicture: user.profilePicture
      ? `${req.protocol}://${req.get("host")}/${user.profilePicture}`
      : null,
    isVerified: user.isVerified,
    createdAt: user.createdAt,
  });
};

exports.updateProfile = async (req, res) => {
  // supports multipart form-data for profile picture; use upload.single('profilePicture')
  try {
    const userId = req.user._id;
    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.bio) updates.bio = req.body.bio;
    if (req.body.password) {
      const salt = await bcrypt.genSalt(10);
      updates.password = await bcrypt.hash(req.body.password, salt);
    }
    if (req.file) {
      // store relative path used by server static route (server serves /uploads)
      updates.profilePicture = `uploads/${req.file.filename}`;
    }

    const updated = await User.findByIdAndUpdate(
      userId,
      { $set: updates, $currentDate: { updatedAt: true } },
      { new: true }
    ).select("-password -verificationToken -verificationTokenExpires");
    res.json({
      message: "Profile updated",
      user: {
        id: updated._id,
        name: updated.name,
        email: updated.email,
        bio: updated.bio,
        profilePicture: updated.profilePicture
          ? `${req.protocol}://${req.get("host")}/${updated.profilePicture}`
          : null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
