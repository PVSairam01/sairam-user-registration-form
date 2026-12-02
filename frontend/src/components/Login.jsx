import { useState } from "react";
import { API } from "../config.js";
import Field from "./Field.jsx";
import SocialButtons from "./SocialButtons.jsx";
import { UserIcon, MailIcon, LockIcon } from "./Icons.jsx";

export default function Login({ onLogin, goSignup, notice }) {
  // "State" = memory of the component. When it changes, the screen updates.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();            // stop the page from refreshing
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      onLogin(data.token, data.user, remember);
    } catch (err) {
      setError(err instanceof TypeError ? "Cannot reach the server. Is the backend running?" : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="avatar"><UserIcon /></div>
      <h1>Welcome Back</h1>
      <p className="subtitle">Sign in to your account</p>

      <form className="card" onSubmit={handleSubmit}>
        {notice && <div className="message success">{notice}</div>}
        {error && <div className="message error">{error}</div>}

        <Field label="Email Address" icon={<MailIcon />} type="email"
               value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" />
        <Field label="Password" icon={<LockIcon />} type="password"
               value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />

        <div className="row">
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Remember me
          </label>
          <a href="#" className="link" onClick={(e) => e.preventDefault()}>Forgot password?</a>
        </div>

        <button className="primary" disabled={loading}>{loading ? "Signing in..." : "Sign In"}</button>

        <p className="switch">
          Don't have an account?{" "}
          <button type="button" className="link-btn" onClick={goSignup}>Sign Up</button>
        </p>

        <SocialButtons onLogin={onLogin} onError={setError} remember={remember} />
      </form>
    </div>
  );
}
