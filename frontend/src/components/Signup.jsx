import { useState } from "react";
import { API } from "../config.js";
import Field from "./Field.jsx";
import SocialButtons from "./SocialButtons.jsx";
import { UserIcon, MailIcon, LockIcon } from "./Icons.jsx";

export default function Signup({ goLogin, onRegistered, onLogin }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      onRegistered(data.message);   // go to the Sign In page with a success message
    } catch (err) {
      setError(err instanceof TypeError ? "Cannot reach the server. Is the backend running?" : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="avatar"><UserIcon /></div>
      <h1>Create Account</h1>
      <p className="subtitle">Join us today</p>

      <form className="card" onSubmit={handleSubmit}>
        {error && <div className="message error">{error}</div>}

        <Field label="Full Name" icon={<UserIcon />}
               value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Enter your full name" />
        <Field label="Email Address" icon={<MailIcon />} type="email"
               value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" />
        <Field label="Password" icon={<LockIcon />} type="password"
               value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />
        <Field label="Confirm Password" icon={<LockIcon />} type="password"
               value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm your password" />

        <button className="primary" disabled={loading}>{loading ? "Creating..." : "Create Account"}</button>

        <p className="switch">
          Already have an account?{" "}
          <button type="button" className="link-btn" onClick={goLogin}>Sign In</button>
        </p>

        <SocialButtons onLogin={onLogin} onError={setError} />
      </form>
    </div>
  );
}
