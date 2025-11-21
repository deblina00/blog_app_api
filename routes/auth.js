const express = require("express");
const router = express.Router();
const { body } = require("express-validator");

const authCtrl = require("../controllers/authController");

// signup
router.post(
  "/signup",
  [
    body("email").isEmail().withMessage("Must be valid email"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password at least 6 chars"),
  ],
  authCtrl.signup
);

// verify email
router.get("/verify-email", authCtrl.verifyEmail);

// login
router.post("/login", authCtrl.login);

module.exports = router;
