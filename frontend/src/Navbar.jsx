export default function Navbar({ authenticated }) {
  return (
    <header className="topbar">
      <a className="brand" href="/" aria-label="SecureAuth home">
        <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3 19 6v5.4c0 4.5-2.9 7.8-7 9.6-4.1-1.8-7-5.1-7-9.6V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg></span>
        <span>secure<span className="brand-light">auth</span></span>
      </a>
      <div className="topbar-right">
        <span className="environment-label"><span className="live-dot" /> {authenticated ? "SESSION ACTIVE" : "IDENTITY PLATFORM"}</span>
      </div>
    </header>
  );
}
