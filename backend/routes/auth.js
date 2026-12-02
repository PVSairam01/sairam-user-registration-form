// routes/auth.js - Sign up, Sign in, and "who am I?"
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");

const router = express.Router();
const googleClient = new OAuth2Client();

const createAuthResponse = (user) => {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });

  return {
    token,
    user: { id: user._id, fullName: user.fullName, email: user.email },
  };
};

const isDuplicateKeyError = (err) => err && err.code === 11000;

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
    if (!user || !user.password) {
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

// ---------- GOOGLE SIGN IN ----------  POST /api/auth/google
router.post("/google", async (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ message: "Google sign-in is not configured." });
  }

  const { credential } = req.body;
  if (typeof credential !== "string" || !credential) {
    return res.status(400).json({ message: "A Google credential is required." });
  }

  let profile;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    profile = ticket.getPayload();
  } catch {
    return res.status(401).json({ message: "Google credential is invalid or expired." });
  }

  if (!profile?.sub || !profile.email || profile.email_verified !== true) {
    return res.status(401).json({ message: "Google did not provide a verified email." });
  }

  try {
    const email = profile.email.toLowerCase();
    let user = await User.findOne({ googleId: profile.sub });

    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        if (user.googleId && user.googleId !== profile.sub) {
          return res.status(409).json({ message: "This email is linked to another Google account." });
        }
        user.googleId = profile.sub;
        await user.save();
      } else {
        user = await User.create({
          fullName: profile.name || email.split("@")[0],
          email,
          googleId: profile.sub,
        });
      }
    }

    return res.json(createAuthResponse(user));
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return res.status(409).json({ message: "This Google account is already linked to another user." });
    }
    console.error("Google sign-in failed:", err.message);
    return res.status(500).json({ message: "Google sign-in could not be completed." });
  }
});

// ---------- FACEBOOK SIGN IN ----------  POST /api/auth/facebook
router.post("/facebook", async (req, res) => {
  const appId = process.env.FACEBOOK_APP_ID;
  const appSecret = process.env.FACEBOOK_APP_SECRET;
  if (!appId || !appSecret) {
    return res.status(503).json({ message: "Facebook sign-in is not configured." });
  }

  const { accessToken } = req.body;
  if (typeof accessToken !== "string" || !accessToken) {
    return res.status(400).json({ message: "A Facebook access token is required." });
  }

  let profile;
  try {
    const graphApiVersion = process.env.FACEBOOK_GRAPH_API_VERSION || "v23.0";
    const graphApiBase = `https://graph.facebook.com/${graphApiVersion}`;
    const debugUrl = new URL(`${graphApiBase}/debug_token`);
    debugUrl.searchParams.set("input_token", accessToken);
    debugUrl.searchParams.set("access_token", `${appId}|${appSecret}`);

    const debugResponse = await fetch(debugUrl);
    if (!debugResponse.ok) {
      return res.status(502).json({ message: "Unable to verify the Facebook token." });
    }

    const debugResult = await debugResponse.json();
    const tokenInfo = debugResult.data;
    if (!tokenInfo?.is_valid || tokenInfo.app_id !== appId || !tokenInfo.user_id) {
      return res.status(401).json({ message: "Facebook access token is invalid or expired." });
    }

    const profileUrl = new URL(`${graphApiBase}/me`);
    profileUrl.searchParams.set("fields", "id,name,email");
    profileUrl.searchParams.set("access_token", accessToken);

    const profileResponse = await fetch(profileUrl);
    if (!profileResponse.ok) {
      return res.status(502).json({ message: "Unable to retrieve the Facebook profile." });
    }

    profile = await profileResponse.json();
    if (!profile.id || profile.id !== tokenInfo.user_id) {
      return res.status(401).json({ message: "Facebook profile does not match the access token." });
    }
    if (typeof profile.email !== "string" || !profile.email) {
      return res.status(400).json({ message: "Facebook must provide an email to create your account." });
    }

  } catch (err) {
    console.error("Facebook token verification failed:", err.message);
    return res.status(502).json({ message: "Facebook sign-in could not be verified." });
  }

  try {
    const email = profile.email.toLowerCase();
    let user = await User.findOne({ facebookId: profile.id });

    if (!user) {
      user = await User.findOne({ email });
      if (user) {
        return res.status(409).json({
          message: "This email already has an account. Sign in with that method before linking Facebook.",
        });
      }

      user = await User.create({
        fullName: profile.name || email.split("@")[0],
        email,
        facebookId: profile.id,
      });
    }

    return res.json(createAuthResponse(user));
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      return res.status(409).json({ message: "This Facebook account is already linked to another user." });
    }
    console.error("Facebook sign-in failed:", err.message);
    return res.status(500).json({ message: "Facebook sign-in could not be completed." });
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
