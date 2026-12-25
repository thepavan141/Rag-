import { useState } from "react";

export default function AuthPage({ onLogin, theme, toggleTheme }) {
    const [isRegister, setIsRegister] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = (e) => {
        e.preventDefault();
        setError("");
        if (!email.trim() || password.length < 6) {
            setError("Please enter a valid email and a password (min 6 characters).");
            return;
        }
        onLogin({ email: email.trim() });
    };

    return (
        <div className="auth-container">
            <button className="theme-btn auth-theme-btn" onClick={toggleTheme}>
                {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
            </button>

            <div className="auth-card">
                <h1>🔬 ResearchPilot</h1>
                <p className="auth-subtitle">
                    {isRegister ? "Create your research account" : "Sign in to your AI PDF Assistant"}
                </p>

                {error && <div className="error-banner">{error}</div>}

                <form onSubmit={handleSubmit} className="auth-form">
                    <label>
                        Email
                        <input
                            type="email"
                            placeholder="student@college.edu"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </label>

                    <label>
                        Password
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </label>

                    <button type="submit" className="primary-btn">
                        {isRegister ? "Create Account" : "Sign In"}
                    </button>
                </form>

                <p className="auth-switch">
                    {isRegister ? "Already have an account?" : "New to ResearchPilot?"}{" "}
                    <button type="button" className="link-btn" onClick={() => setIsRegister(!isRegister)}>
                        {isRegister ? "Sign In" : "Register"}
                    </button>
                </p>
            </div>
        </div>
    );
}