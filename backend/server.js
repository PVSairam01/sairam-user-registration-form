// server.js - the starting point of our backend
require("dotenv").config();            // reads the .env file
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const session = require("express-session");
const passport = require("passport");

const app = express();

app.use(cors());           // lets our React app (port 5173) talk to this server (port 5000)
app.use(express.json());   // lets the server understand JSON sent from React
if (process.env.GOOGLE_OAUTH_SESSION_SECRET) {
  if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
  app.use(session({
    secret: process.env.GOOGLE_OAUTH_SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 10 * 60 * 1000,
    },
  }));
}
app.use(passport.initialize());

// All URLs starting with /api/auth are handled in routes/auth.js
app.use("/api/auth", require("./routes/auth"));

// Connect to MongoDB first, then start the server
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    app.listen(process.env.PORT, () =>
      console.log(`✅ Server running at http://localhost:${process.env.PORT}`)
    );
  })
  .catch((err) => console.log("❌ MongoDB connection failed:", err.message));
