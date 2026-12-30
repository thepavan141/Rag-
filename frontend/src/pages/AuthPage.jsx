import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sun,
} from "lucide-react";
import { supabase } from "../services/supabase";

export default function AuthPage({ theme, toggleTheme }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!email.trim() || password.length < 6) {
      setError("Please enter a valid email and password (min 6 characters).");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpErr) throw signUpErr;
        if (!data.session) {
          setInfo("Account created! Check your email to confirm, or sign in.");
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grampus-auth-shell">
      <div className="wave-bg" />
      <button className="auth-theme-toggle" onClick={toggleTheme} title="Toggle Theme">
        {theme === "dark" ? <Sun size={18} strokeWidth={1.8} /> : <Moon size={18} strokeWidth={1.8} />}
      </button>

      <div className="auth-split">
        {/* Left Brand Showcase */}
        <div className="auth-brand-side">
          <img
            src="/grampus-logo.jpg"
            alt="Grampus Logo"
            className="auth-brand-logo grampus-logo-blend"
          />
          <h1 className="brand-wordmark large">
            Gram<span>pus</span>
          </h1>
          <p className="brand-tagline">Chat Smarter. Go Further.</p>
        </div>

        {/* Right Login / SignUp Card */}
        <div className="auth-glass-card">
          {isRegister && (
            <button
              type="button"
              className="card-back-btn"
              onClick={() => {
                setIsRegister(false);
                setError("");
                setInfo("");
              }}
            >
              <ArrowLeft size={16} strokeWidth={1.8} />
              <span>Back to Login</span>
            </button>
          )}

          <h2>{isRegister ? "Create Account" : "Welcome Back"}</h2>
          <p className="auth-sub">
            {isRegister
              ? "Sign up to start chatting with your PDFs"
              : "Sign in to continue your journey"}
          </p>

          {error && <div className="error-banner">{error}</div>}
          {info && <div className="info-banner">{info}</div>}

          <form onSubmit={handleSubmit} className="grampus-auth-form">
            <div className="input-pill-wrap">
              <Mail size={18} strokeWidth={1.8} className="input-icon" />
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="input-pill-wrap">
              <Lock size={18} strokeWidth={1.8} className="input-icon" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} strokeWidth={1.8} /> : <Eye size={18} strokeWidth={1.8} />}
              </button>
            </div>

            <button type="submit" className="orange-pill-btn" disabled={loading}>
              <span>{loading ? "Please wait..." : isRegister ? "Sign Up" : "Login"}</span>
              {!loading && <ArrowRight size={17} strokeWidth={2} />}
            </button>
          </form>

          <div className="or-divider">
            <span>or</span>
          </div>

          <button type="button" className="google-pill-btn" onClick={handleGoogleLogin}>
            <span className="google-g">G</span>
            <span>Continue with Google</span>
          </button>

          <p className="auth-switch">
            {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              className="orange-link-btn"
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
                setInfo("");
              }}
            >
              {isRegister ? "Login" : "Sign Up"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
