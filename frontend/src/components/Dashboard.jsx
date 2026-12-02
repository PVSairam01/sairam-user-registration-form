import { UserIcon } from "./Icons.jsx";

// The page users see AFTER they sign in successfully.
export default function Dashboard({ user, onLogout }) {
  return (
    <div className="page">
      <div className="avatar"><UserIcon /></div>
      <h1>Hello, {user.fullName}!</h1>
      <p className="subtitle">You are signed in as {user.email}</p>
      <div className="card">
        <p className="switch" style={{ marginTop: 0 }}>
          🎉 Your full stack app works: React → Node → MongoDB.
        </p>
        <button className="primary" onClick={onLogout}>Sign Out</button>
      </div>
    </div>
  );
}
