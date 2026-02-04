const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const pool = require("../database/db");
const { JWT_SECRET } = require("../middleware/auth");

const router = express.Router();

router.post("/", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: "Email/password required" });

  try {
    console.log("Login attempt for email:", email);
    const user = await User.findOne({ email });

    if (!user) {
      console.log("User not found:", email);
      return res.status(400).json({ message: "Wrong credentials!" });
    }

    if (user.password !== password) {
      console.log("Password mismatch for:", email);
      return res.status(400).json({ message: "Wrong credentials!" });
    }

    console.log("Login successful for:", email, "Role:", user.role);
    const token = jwt.sign(
      { email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({ message: "Login success!", token });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Login failed: " + err.message });
  }
});

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "All fields required" });

    if (await User.findOne({ email }))
      return res.status(400).json({ message: "Email exists" });

    await User.create({ name, email, password, role: "developer" });
    console.log("User registered successfully:", email);
    res.json({ message: "Registered! Please login." });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ message: "Registration failed" });
  }
});

router.post("/forgot", async (req, res) => {
  let client;
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res.status(400).json({ message: "Email and new password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "No user found with that email" });
    }

    client = await pool.connect();
    const result = await client.query(
      'UPDATE users SET password = $1 WHERE email = $2 RETURNING *',
      [newPassword, email]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "Failed to update password" });
    }

    res.json({ message: "Password updated successfully. Please login with your new password." });
  } catch (err) {
    res.status(500).json({ message: "Password reset failed" });
  } finally {
    if (client) client.release();
  }
});

module.exports = router;