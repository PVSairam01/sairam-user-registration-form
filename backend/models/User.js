// A "model" describes what one user looks like in the database.
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // saved as a scrambled (hashed) password
  },
  { timestamps: true } // MongoDB adds createdAt and updatedAt automatically
);

module.exports = mongoose.model("User", userSchema);
