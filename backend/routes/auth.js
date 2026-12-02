// routes/auth.js - Sign up, Sign in, and "who am I?"
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

// ---------- SIGN UP ----------  POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "Please fill in all fields." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).json({ message: "This email is already registered. Please sign in." });
    }

    // Never store real passwords! Scramble (hash) it first.
    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({ fullName, email, password: hashedPassword });
    res.status(201).json({ message: "Account created! You can sign in now." });
  } catch (err) {
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ---------- SIGN IN ----------  POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password, remember } = req.body;

    const user = await User.findOne({ email: (email || "").toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: "Wrong email or password." });
    }

    const correct = await bcrypt.compare(password || "", user.password);
    if (!correct) {
      return res.status(400).json({ message: "Wrong email or password." });
    }

    // A token is like a digital ticket proving the user is logged in.
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: remember ? "7d" : "1d",
    });

    res.json({
      token,
      user: { id: user._id, fullName: user.fullName, email: user.email },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

// ---------- WHO AM I ----------  GET /api/auth/me  (needs the token)
router.get("/me", async (req, res) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.replace("Bearer ", "");
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return res.status(401).json({ message: "User not found." });
    res.json({ user: { id: user._id, fullName: user.fullName, email: user.email } });
  } catch (err) {
    res.status(401).json({ message: "Please sign in again." });
  }
});

module.exports = router;
