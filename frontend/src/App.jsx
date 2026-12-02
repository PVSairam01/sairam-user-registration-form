import { useState, useEffect } from "react";
import { API } from "./config.js";
import Login from "./components/Login.jsx";
import Signup from "./components/Signup.jsx";
import Dashboard from "./components/Dashboard.jsx";

export default function App() {
  const [page, setPage] = useState("login");   // "login" | "signup"
  const [user, setUser] = useState(null);      // null = not signed in
  const [notice, setNotice] = useState("");
  const [checking, setChecking] = useState(true);

  // When the website opens, check if the user already has a saved token.
  useEffect(() => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    if (!token) {
      setChecking(false);
      return;
    }
    fetch(`${API}/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem("token");
        sessionStorage.removeItem("token");
      })
      .finally(() => setChecking(false));
  }, []);

  function handleLogin(token, userData, remember) {
    // "Remember me" ticked  -> keep the token even after closing the browser
    // not ticked            -> forget it when the browser tab closes
    (remember ? localStorage : sessionStorage).setItem("token", token);
    setUser(userData);
  }

  function handleLogout() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    setUser(null);
    setPage("login");
  }

  if (checking) return null;
  if (user) return <Dashboard user={user} onLogout={handleLogout} />;

  if (page === "signup") {
    return (
      <Signup
        goLogin={() => { setNotice(""); setPage("login"); }}
        onRegistered={(msg) => { setNotice(msg); setPage("login"); }}
        onLogin={handleLogin}
      />
    );
  }
  return <Login onLogin={handleLogin} goSignup={() => setPage("signup")} notice={notice} />;
}
