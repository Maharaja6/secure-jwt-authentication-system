import { useEffect, useState } from "react";
import API, { ensureCsrfToken, setCsrfToken } from "./api";
import Login from "./Login";
import Register from "./Register";
import Dashboard from "./Dashboard";
import Navbar from "./Navbar";

export default function App() {
  const [view, setView] = useState("login");
  const [user, setUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;
    ensureCsrfToken()
      .then(() => API.get("/auth/session"))
      .then(({ data }) => { if (active) setUser(data.username); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setCheckingSession(false); });
    return () => { active = false; };
  }, []);

  const handleLogin = (username) => setUser(username);
  const handleLogout = () => {
    setCsrfToken("");
    setUser(null);
    setView("login");
  };

  return (
    <div className="app-shell">
      <Navbar authenticated={Boolean(user)} />
      {checkingSession ? (
        <main className="session-loading" aria-live="polite">
          <span className="loading-mark" />
          <p>Checking your session</p>
        </main>
      ) : user ? (
        <Dashboard username={user} onLogout={handleLogout} />
      ) : view === "register" ? (
        <Register onRegistered={() => setView("login")} onBack={() => setView("login")} />
      ) : (
        <Login onLogin={handleLogin} onCreateAccount={() => setView("register")} />
      )}
    </div>
  );
}
