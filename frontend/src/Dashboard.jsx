import { useEffect, useState } from "react";
import API, { setCsrfToken } from "./api";

function Icon({ name }) {
  const paths = {
    user: <><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c.5-3.3 2.8-5 6.5-5s6 1.7 6.5 5"/></>,
    shield: <><path d="M12 3 19 6v5.4c0 4.5-2.9 7.8-7 9.6-4.1-1.8-7-5.1-7-9.6V6l7-3Z"/><path d="m9 12 2 2 4-4"/></>,
    database: <><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  };
  return <svg viewBox="0 0 24 24" className="line-icon" aria-hidden="true">{paths[name]}</svg>;
}

export default function Dashboard({ username, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    API.get("/profile")
      .then(({ data }) => { if (active) setProfile(data); })
      .catch(() => { if (active) setError("Your session could not be verified. Please sign in again."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function logout() {
    setLoggingOut(true);
    try { await API.post("/logout"); setCsrfToken(""); }
    catch { setError("We couldn't confirm sign out with the server. Please refresh the page."); setLoggingOut(false); return; }
    onLogout();
  }

  return (
    <main className="dashboard-page">
      <div className="dashboard-topline"><div><p className="eyebrow muted">ACCOUNT OVERVIEW</p><h1>Your workspace</h1><p className="dashboard-subtitle">A clear view of your identity and current session.</p></div><button className="signout-button" onClick={logout} disabled={loggingOut}>{loggingOut ? "Signing out…" : "Sign out"}<span aria-hidden="true">↗</span></button></div>
      {error && <div className="form-alert dashboard-alert" role="alert">{error}</div>}
      <section className="welcome-card">
        <div className="welcome-copy"><span className="welcome-label">SIGNED IN AS</span><h2>{profile?.username || username}</h2><p>Your account is active. The API has verified your signed session.</p></div>
        <div className="welcome-emblem"><Icon name="shield" /></div>
        <span className="welcome-status"><i /> {loading ? "CHECKING SESSION" : profile ? "SESSION VERIFIED" : "SESSION UNAVAILABLE"}</span>
      </section>
      <div className="section-heading"><div><p className="eyebrow muted">SYSTEM DETAILS</p><h2>Security at a glance</h2></div><span className="section-note">Live account information</span></div>
      <section className="detail-grid">
        <article className="detail-card"><div className="detail-icon"><Icon name="user" /></div><p className="detail-label">ACCOUNT</p><h3>{loading ? "Checking…" : profile?.username || username}</h3><p className="detail-description">Your registered username</p></article>
        <article className="detail-card"><div className="detail-icon"><Icon name="shield" /></div><p className="detail-label">AUTHENTICATION</p><h3>{loading ? "Checking…" : profile ? "Verified" : "Unavailable"}</h3><p className="detail-description">JWT signature and expiry checked by API</p></article>
        <article className="detail-card"><div className="detail-icon"><Icon name="database" /></div><p className="detail-label">DATABASE</p><h3>MySQL</h3><p className="detail-description">Account records stored in MySQL</p></article>
        <article className="detail-card"><div className="detail-icon"><Icon name="clock" /></div><p className="detail-label">SESSION</p><h3>Time-limited</h3><p className="detail-description">Sign in again when your session expires</p></article>
      </section>
      <section className="stack-card"><div><p className="eyebrow muted">UNDER THE HOOD</p><h2>Built with a focused stack</h2><p>Each part has a clear responsibility in the authentication flow.</p></div><div className="stack-list"><span>React</span><span>FastAPI</span><span>JWT</span><span>MySQL</span><span>bcrypt</span><span>Axios</span></div></section>
      <footer className="dashboard-footer"><span>SECUREAUTH</span><span>Private access, made straightforward.</span><span>API {loading ? "CHECKING" : profile ? "CONNECTED" : "UNAVAILABLE"}</span></footer>
    </main>
  );
}
