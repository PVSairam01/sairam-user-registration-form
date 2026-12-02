// routes/auth.js - Sign up, Sign in, and "who am I?"
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const passport = require("passport");
const { Strategy: GoogleStrategy } = require("passport-google-oauth20");
const User = require("../models/User");

const router = express.Router();
const googleCallbackUrl = process.env.GOOGLE_CALLBACK_URL
  || `http://localhost:${process.env.PORT || 5000}/api/auth/google/callback`;
const googleOAuthConfigured = Boolean(
  process.env.GOOGLE_CLIENT_ID
  && process.env.GOOGLE_CLIENT_SECRET
  && process.env.GOOGLE_OAUTH_SESSION_SECRET
);

const escapeInlineJson = (value) => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => (
  `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`
));

const sendGooglePopupResult = (res, result) => {
  let frontendOrigin;
  try {
    frontendOrigin = new URL(process.env.FRONTEND_URL || "http://localhost:5173").origin;
  } catch {
    console.error("Google sign-in failed: FRONTEND_URL must be a valid URL.");
    return res.status(500).send("Google sign-in is not configured correctly.");
  }

  const message = escapeInlineJson({ type: "google-auth-result", ...result });
  const targetOrigin = escapeInlineJson(frontendOrigin);
  return res
    .set("Cache-Control", "no-store")
    .type("html")
    .send(`<!doctype html><html><body><p>Returning to the app...</p><script>
      if (window.opener) window.opener.postMessage(${message}, ${targetOrigin});
      window.close();
    </script></body></html>`);
};

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use("google", new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: googleCallbackUrl,
    state: true,
  }, async (_accessToken, _refreshToken, profile, done) => {
    const email = profile.emails?.[0]?.value?.toLowerCase();
    const verifiedEmail = profile._json?.email_verified === true
      || profile._json?.verified_email === true
      || profile.emails?.some((entry) => entry.verified === true);

    if (!profile.id || !email || !verifiedEmail) {
      return done(null, false, { message: "Google did not provide a verified email." });
    }

    try {
      let user = await User.findOne({ googleId: profile.id });

      if (!user) {
        user = await User.findOne({ email });
        if (user) {
          if (user.googleId && user.googleId !== profile.id) {
            return done(null, false, { message: "This email is linked to another Google account." });
          }
          user.googleId = profile.id;
          await user.save();
        } else {
          user = await User.create({
            fullName: profile.displayName || email.split("@")[0],
            email,
            googleId: profile.id,
          });
        }
      }

      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));
}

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

// ---------- GOOGLE SIGN IN ----------  GET /api/auth/google
router.get("/google", (req, res, next) => {
  if (!googleOAuthConfigured) {
    return sendGooglePopupResult(res, {
      message: "Google sign-in is not configured. Set its backend OAuth credentials and session secret.",
    });
  }

  return passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
  })(req, res, next);
});

router.get("/google/callback", (req, res, next) => {
  if (!googleOAuthConfigured) {
    return sendGooglePopupResult(res, { message: "Google sign-in is not configured." });
  }

  return passport.authenticate("google", { session: false }, (err, user, info) => {
    if (err) {
      if (isDuplicateKeyError(err)) {
        return sendGooglePopupResult(res, {
          message: "This Google account is already linked to another user.",
        });
      }
      console.error("Google sign-in failed:", err.message);
      return sendGooglePopupResult(res, { message: "Google sign-in could not be completed." });
    }
    if (!user) {
      return sendGooglePopupResult(res, {
        message: info?.message || "Google sign-in could not be completed.",
      });
    }

    return sendGooglePopupResult(res, { token: createAuthResponse(user).token });
  })(req, res, next);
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
