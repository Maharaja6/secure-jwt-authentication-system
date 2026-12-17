import { useState } from "react";
import API, { setCsrfToken } from "./api";

function EyeIcon({ visible }) {
  return visible ? (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3 21 21M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.8 5 9.5 6-.3.5-1.4 2.2-3.4 3.8M6.2 6.2C3.9 7.7 2.6 9.8 2.5 11c.7 1 4.3 6 9.5 6 1 0 1.9-.2 2.7-.5"/></svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>
  );
}

export default function Login({ onLogin, onCreateAccount }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Enter your username and password to continue.");
      return;
    }
    setLoading(true);
    try {
      const body = new URLSearchParams({ username: username.trim(), password });
      const { data } = await API.post("/login", body, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      setCsrfToken(data.csrf_token);
      setUsername("");
      setPassword("");
      onLogin(data.username || username.trim());
    } catch (err) {
      setError(err.response?.data?.detail || "We couldn't reach the service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="intro-panel">
        <div className="intro-content">
          <p className="eyebrow"><span className="eyebrow-line" /> PRIVATE BY DESIGN</p>
          <h1>Your work.<br /><span>Your identity.</span><br />Kept secure.</h1>
          <p className="intro-copy">A straightforward, carefully protected space to access your account and manage your session.</p>
          <div className="intro-footnote"><span className="shield-mini">✓</span><span>Protected access, without the noise.</span></div>
        </div>
        <div className="panel-coordinate">SECUREAUTH / ACCESS PORTAL</div>
        <div className="panel-orbit orbit-one" /><div className="panel-orbit orbit-two" />
      </section>

      <section className="form-panel">
        <div className="form-panel-inner">
          <div className="form-heading">
            <p className="eyebrow muted">WELCOME BACK</p>
            <h2>Sign in to your account</h2>
            <p>Enter your details to continue to your workspace.</p>
          </div>
          <form autoComplete="off" onSubmit={handleSubmit} className="auth-form">
            {error && <div className="form-alert" role="alert">{error}</div>}
            <label className="field-label" htmlFor="login-username">Username</label>
            <input id="login-username" className="text-input" autoComplete="username" autoFocus required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Your username" maxLength={30} />
            <div className="field-label-row"><label className="field-label" htmlFor="login-password">Password</label></div>
            <div className="password-field">
              <input id="login-password" className="text-input" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />
              <button className="visibility-button" type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}><EyeIcon visible={showPassword} /></button>
            </div>
            <button className="primary-button" type="submit" disabled={loading}>{loading ? <><span className="button-spinner" /> Signing in</> : <>Sign in <span aria-hidden="true">↗</span></>}</button>
          </form>
          <p className="switch-copy">New to SecureAuth? <button type="button" className="text-button" onClick={onCreateAccount}>Create an account</button></p>
          <div className="form-security"><span className="lock-icon">⌑</span> Your session is protected with signed tokens and secure cookies.</div>
        </div>
      </section>
    </main>
  );
}
