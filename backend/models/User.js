// A "model" describes what one user looks like in the database.
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String }, // OAuth users do not have a local password.
    googleId: { type: String, unique: true, sparse: true },
    facebookId: { type: String, unique: true, sparse: true },
  },
  { timestamps: true } // MongoDB adds createdAt and updatedAt automatically
);

module.exports = mongoose.model("User", userSchema);
