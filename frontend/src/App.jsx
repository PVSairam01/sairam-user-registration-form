import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5001/api/auth";

function App() {
    const [page, setPage] = useState("login");

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    // Check whether a user is already logged in
    useEffect(() => {
        const verifyLogin = async () => {
            const token = localStorage.getItem("token");

            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const response = await fetch(`${API_URL}/me`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message);
                }

                setUser(data.user);

            } catch (err) {
                localStorage.removeItem("token");
            } finally {
                setLoading(false);
            }
        };

        verifyLogin();
    }, []);

    // Handle form input changes
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Register or login
    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setMessage("");
        setSubmitting(true);

        try {
            const endpoint =
                page === "register" ? "/register" : "/login";

            const payload =
                page === "register"
                    ? formData
                    : {
                        email: formData.email,
                        password: formData.password
                    };

            const response = await fetch(`${API_URL}${endpoint}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Something went wrong");
            }

            // Save authentication token
            localStorage.setItem("token", data.token);

            // Display logged-in user
            setUser(data.user);

            setMessage(data.message);

            setFormData({
                name: "",
                email: "",
                password: ""
            });

        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Logout
    const handleLogout = () => {
        localStorage.removeItem("token");

        setUser(null);
        setPage("login");
        setMessage("You have logged out successfully.");
        setError("");
    };

    // Switch between login and registration
    const switchPage = (selectedPage) => {
        setPage(selectedPage);
        setShowPassword(false);
        setMessage("");
        setError("");

        setFormData({
            name: "",
            email: "",
            password: ""
        });
    };

    if (loading) {
        return (
            <div className="loading-screen">
                Checking authentication...
            </div>
        );
    }

    // Dashboard
    if (user) {
        return (
            <main className="dashboard-page">
                <nav className="top-navbar">
                    <div className="brand">
                        SAIRAM<span>AUTH</span>
                    </div>

                    <button
                        className="logout-btn"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                </nav>

                <section className="welcome-card">
                    <div className="success-icon">✓</div>

                    <p className="eyebrow">
                        AUTHENTICATION SUCCESSFUL
                    </p>

                    <h1>
                        Welcome, <span>{user.name}</span>!
                    </h1>

                    <p className="welcome-description">
                        You have successfully logged into
                        your Sairam Authentication account.
                    </p>

                    <div className="user-details">
                        <h3>Your Account Details</h3>

                        <div className="detail-row">
                            <span>Full Name</span>
                            <strong>{user.name}</strong>
                        </div>

                        <div className="detail-row">
                            <span>Email Address</span>
                            <strong>{user.email}</strong>
                        </div>

                        <div className="detail-row">
                            <span>Account ID</span>
                            <strong>{user.id || user._id}</strong>
                        </div>
                    </div>

                    <button
                        className="dashboard-logout"
                        onClick={handleLogout}
                    >
                        Sign Out
                    </button>
                </section>
            </main>
        );
    }

    // Login and registration pages
    return (
        <main className="auth-page">

            <section className="auth-left">
                <div className="left-content">
                    <div className="brand light-brand">
                        SAIRAM<span>AUTH</span>
                    </div>

                    <p className="left-label">
                        YOUR ACCOUNT. YOUR SPACE.
                    </p>

                    <h1>
                        Welcome to your
                        <span> digital space.</span>
                    </h1>

                    <p className="left-description">
                        A simple and secure authentication
                        experience. Create your account,
                        sign in and manage your personal
                        profile.
                    </p>

                    <div className="feature-list">
                        <p>✓ Secure password protection</p>
                        <p>✓ Personal user dashboard</p>
                        <p>✓ Your information in one place</p>
                    </div>
                </div>

                <p className="left-footer">
                    © 2026 Sairam Authentication
                </p>
            </section>

            <section className="auth-right">
                <div className="auth-card">

                    <div className="mobile-brand brand">
                        SAIRAM<span>AUTH</span>
                    </div>

                    <div className="auth-heading">
                        <p className="eyebrow">
                            {page === "register"
                                ? "CREATE YOUR ACCOUNT"
                                : "WELCOME BACK"}
                        </p>

                        <h2>
                            {page === "register"
                                ? "Create account"
                                : "Sign in"}
                        </h2>

                        <p>
                            {page === "register"
                                ? "Enter your details to get started."
                                : "Enter your credentials to access your account."}
                        </p>
                    </div>

                    <div className="auth-tabs">
                        <button
                            className={page === "login" ? "active" : ""}
                            onClick={() => switchPage("login")}
                            type="button"
                        >
                            Sign In
                        </button>

                        <button
                            className={page === "register" ? "active" : ""}
                            onClick={() => switchPage("register")}
                            type="button"
                        >
                            Register
                        </button>
                    </div>

                    {message && (
                        <div className="success-message">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="error-message">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

                        {page === "register" && (
                            <div className="form-group">
                                <label htmlFor="name">
                                    Full Name
                                </label>

                                <input
                                    id="name"
                                    type="text"
                                    name="name"
                                    placeholder="Enter your full name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    autoComplete="name"
                                    required
                                />
                            </div>
                        )}

                        <div className="form-group">
                            <label htmlFor="email">
                                Email Address
                            </label>

                            <input
                                id="email"
                                type="email"
                                name="email"
                                placeholder="Enter your email"
                                value={formData.email}
                                onChange={handleChange}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="password">
                                Password
                            </label>

                            <div className="password-input">
                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Enter your password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    autoComplete={
                                        page === "register"
                                            ? "new-password"
                                            : "current-password"
                                    }
                                    minLength={8}
                                    required
                                />

                                <button
                                    className="password-toggle"
                                    type="button"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    aria-pressed={showPassword}
                                    aria-controls="password"
                                    onClick={() => setShowPassword((visible) => !visible)}
                                >
                                    <svg
                                        aria-hidden="true"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        {showPassword ? (
                                            <>
                                                <path d="M3 3l18 18" />
                                                <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                                                <path d="M9.9 5.2A11 11 0 0112 5c5.5 0 9 7 9 7a15.7 15.7 0 01-3 3.8" />
                                                <path d="M6.2 6.2C3.9 7.7 2 12 2 12s3.5 7 10 7a10.7 10.7 0 004-.8" />
                                            </>
                                        ) : (
                                            <>
                                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                                                <circle cx="12" cy="12" r="3" />
                                            </>
                                        )}
                                    </svg>
                                </button>
                            </div>

                            {page === "register" && (
                                <small>
                                    Password must have at least 8 characters.
                                </small>
                            )}
                        </div>

                        <button
                            className="submit-btn"
                            type="submit"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Please wait..."
                                : page === "register"
                                    ? "Create Account"
                                    : "Sign In"}
                        </button>

                    </form>

                    <div className="auth-footer">
                        {page === "register"
                            ? "Already have an account?"
                            : "Don't have an account?"}

                        <button
                            type="button"
                            onClick={() =>
                                switchPage(
                                    page === "register"
                                        ? "login"
                                        : "register"
                                )
                            }
                        >
                            {page === "register"
                                ? "Sign In"
                                : "Create Account"}
                        </button>
                    </div>

                </div>
            </section>
        </main>
    );
}

export default App;