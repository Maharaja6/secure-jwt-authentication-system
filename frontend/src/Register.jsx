import { useState } from "react";
import API from "./api";

export default function Register({ onRegistered, onBack }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const rules = [
    { label: "At least 10 characters", valid: password.length >= 10 },
    { label: "One uppercase and one lowercase letter", valid: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "At least one number", valid: /\d/.test(password) },
  ];

  async function handleSubmit(event) {
    event.preventDefault();
    setError(""); setSuccess("");
    if (!/^[A-Za-z0-9_.-]{3,30}$/.test(username.trim())) {
      setError("Use 3–30 characters: letters, numbers, dots, underscores or hyphens."); return;
    }
    if (password !== confirmPassword) { setError("The passwords don't match."); return; }
    if (!rules.every((rule) => rule.valid)) { setError("Choose a password that meets all the requirements."); return; }
    setLoading(true);
    try {
      const { data } = await API.post("/register", { username: username.trim(), password });
      setSuccess(data.message || "Your account is ready. You can sign in now.");
      window.setTimeout(onRegistered, 900);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(Array.isArray(detail) ? detail.map((item) => item.msg).join(" ") : detail || "We couldn't create your account. Please try again.");
    } finally { setLoading(false); }
  }

  return (
    <main className="auth-layout">
      <section className="intro-panel register-intro">
        <div className="intro-content">
          <p className="eyebrow"><span className="eyebrow-line" /> A BETTER WAY TO SIGN IN</p>
          <h1>Start with<br /><span>the right</span><br />foundations.</h1>
          <p className="intro-copy">Create an account with a strong password. Your credentials are hashed before they are stored.</p>
          <div className="intro-footnote"><span className="shield-mini">✓</span><span>Only the essentials. Nothing more.</span></div>
        </div>
        <div className="panel-coordinate">SECUREAUTH / NEW ACCOUNT</div>
        <div className="panel-orbit orbit-one" /><div className="panel-orbit orbit-two" />
      </section>
      <section className="form-panel">
        <div className="form-panel-inner register-inner">
          <div className="form-heading"><p className="eyebrow muted">GET STARTED</p><h2>Create your account</h2><p>It takes less than a minute to set things up.</p></div>
          <form onSubmit={handleSubmit} className="auth-form">
            {error && <div className="form-alert" role="alert">{error}</div>}
            {success && <div className="form-success" role="status">{success}</div>}
            <label className="field-label" htmlFor="register-username">Username</label>
            <input id="register-username" className="text-input" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Choose a username" maxLength={30} />
            <label className="field-label" htmlFor="register-password">Password</label>
            <input id="register-password" className="text-input" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a strong password" />
            <div className="password-rules">{rules.map((rule) => <span key={rule.label} className={rule.valid ? "rule-valid" : ""}><i>{rule.valid ? "✓" : "·"}</i>{rule.label}</span>)}</div>
            <label className="field-label" htmlFor="register-confirm">Confirm password</label>
            <input id="register-confirm" className="text-input" type="password" autoComplete="new-password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Enter your password again" />
            <button className="primary-button" type="submit" disabled={loading}>{loading ? <><span className="button-spinner" /> Creating account</> : <>Create account <span aria-hidden="true">↗</span></>}</button>
          </form>
          <p className="switch-copy">Already registered? <button type="button" className="text-button" onClick={onBack}>Sign in</button></p>
          <div className="form-security"><span className="lock-icon">⌑</span> Passwords are hashed using bcrypt before storage.</div>
        </div>
      </section>
    </main>
  );
}
