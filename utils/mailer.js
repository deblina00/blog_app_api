const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

exports.sendVerificationEmail = async (to, token) => {
  const verifyUrl = `${process.env.BASE_URL}/api/auth/verify-email?token=${token}`;
  const mailOptions = {
    from: process.env.FROM_EMAIL,
    to,
    subject: "Verify your email",
    html: `<p>Please verify your email by clicking <a href="${verifyUrl}">here</a>.</p><p>If that doesn't work, copy-paste this URL: ${verifyUrl}</p>`,
  };
  return transporter.sendMail(mailOptions);
};
