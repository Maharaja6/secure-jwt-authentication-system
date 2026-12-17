# SecureAuth — JWT Authentication System

A full-stack account authentication project built with React, FastAPI, JWT and MySQL. This revision keeps the original stack and core registration/login/profile workflow while tightening the API configuration and rebuilding the interface around a quieter, more practical product layout.

## What changed in this revision

### Backend
- Moved JWT and database configuration to environment variables; no secret or database password is committed.
- Added issuer, audience, expiry and subject checks to signed JWT validation.
- Changed browser authentication to an `HttpOnly` access-token cookie so frontend JavaScript cannot read the access token.
- Added a separate CSRF cookie and request-header check for logout.
- Added Pydantic validation for usernames and passwords.
- Added duplicate-username handling and consistent database connection cleanup/rollback.
- Added `/health` and `/auth/session` endpoints.
- Added basic per-process rate limits for registration and login.
- Kept parameterized SQL statements and cookie-based session verification.

### Frontend
- Replaced the production-only API URL with `VITE_API_URL`.
- Added session verification on initial page load; the app no longer trusts the presence of a browser-stored token.
- Reworked login and registration as accessible forms with keyboard submission, useful validation and loading/error states.
- Added a shared CSRF bootstrap request and automatic one-time recovery from stale CSRF tokens, so users can retry login without refreshing the page.
- Rebuilt the dashboard with accurate MySQL/JWT details and responsive layouts.
- Removed the old SQLite labels and unused placeholder profile component.

### Design direction
The interface uses a restrained forest-green and warm-neutral palette, simple line icons, a clear typographic hierarchy and purposeful spacing. It avoids decorative gradients, excessive motion and placeholder metrics.

## Project structure

```text
secureauth/
├── backend/
│   ├── auth.py
│   ├── config.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── check_db.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Login.jsx
│   │   ├── Navbar.jsx
│   │   ├── Register.jsx
│   │   ├── api.js
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```

## Requirements

- Python 3.11 or 3.12
- Node.js 20.19+ or 22.12+
- MySQL 8+ (or a compatible MySQL server)

## 1. Create the MySQL database

In MySQL Workbench, run:

```sql
CREATE DATABASE secureauth CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Use your existing database name instead if your users table is already stored elsewhere. The API creates the `users` table at startup when it does not exist.

## 2. Configure the backend

```bash
cd backend
python -m venv .venv
```

Windows PowerShell / CMD:

```powershell
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env`. Generate a fresh secret with:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Set the output as `JWT_SECRET_KEY`. Set your MySQL host, port, username, password and database name. Keep `.env` private and do not commit it.

Start the API from the `backend` folder:

```bash
uvicorn main:app --reload --env-file .env
```

API docs: `http://127.0.0.1:8000/docs`. The browser flow uses cookies and CSRF validation; use a cookie-aware API client for manual protected-route testing.

## 3. Configure the frontend

Open another terminal:

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

The frontend runs at `http://localhost:5173` by default. `VITE_API_URL` should point to the backend origin, without a trailing slash.

## 4. Production configuration

Set these environment variables in the backend hosting service:

- `JWT_SECRET_KEY`: a new random secret, at least 32 characters.
- `JWT_ISSUER=secureauth-api`
- `JWT_AUDIENCE=secureauth-web`
- `ACCESS_TOKEN_EXPIRE_MINUTES=30`
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`: your MySQL connection values.
- `COOKIE_SECURE=true`
- `FRONTEND_ORIGINS`: exact deployed frontend origin, e.g. `https://your-frontend.onrender.com`.

Set `VITE_API_URL` in the frontend hosting service to the deployed backend origin, e.g. `https://your-backend.onrender.com`. Rebuild/redeploy the frontend after changing this variable.

Because the browser uses cookies, keep the frontend and API on HTTPS in production and configure the exact allowed frontend origin. If you use a different domain arrangement, review cookie `SameSite` and CSRF settings before deployment.

## Authentication flow

1. Registration validates input and stores a bcrypt password hash in MySQL.
2. Login verifies the submitted password and issues a signed, short-lived JWT.
3. The API places the JWT in an `HttpOnly` cookie; JavaScript cannot read the access token.
4. The frontend asks `/auth/session` to verify the session on page load.
5. Protected endpoints validate the JWT signature, expiry, issuer and audience.
6. The frontend obtains a CSRF cookie and matching token from `/auth/csrf`; a shared in-flight request prevents duplicate initialization. It keeps the non-secret token in memory and sends it in a request header. If the API reports a CSRF mismatch, the frontend refreshes the token and retries that request once automatically. Login, registration and logout require the matching cookie/header pair. Logout clears both cookies.

## Important security notes

- Rotate any JWT secret that was previously committed or shared. Existing sessions signed with the old key will stop working after rotation.
- If a real database password or production secret was ever committed to Git, rotate it; deleting it from the latest source is not enough to remove it from Git history.
- The included `slowapi` limiter uses in-process memory. It is useful for a single API process/demo deployment, but it is not a shared production rate limiter across multiple workers or instances. Use a Redis-backed limiter or an edge/WAF rule for a scaled deployment.
- This project is an educational authentication implementation, not a substitute for a security review before handling sensitive production accounts.

## Verification checklist

- [ ] Create a user with a valid password.
- [ ] Confirm duplicate usernames return HTTP 409.
- [ ] Confirm invalid usernames/passwords are rejected.
- [ ] Sign in and confirm `/auth/session` returns the username.
- [ ] Open `/profile` without a cookie and confirm HTTP 401.
- [ ] Wait for expiry or use a test token and confirm expired tokens are rejected.
- [ ] Sign out and confirm the session is cleared.
- [ ] Confirm the browser cannot read the `access_token` cookie (HttpOnly).
- [ ] Confirm the frontend is using the intended backend URL.

## Original project

This revision is based on the uploaded Secure JWT Authentication System project. The existing React + FastAPI + MySQL stack and core learning objective have been retained.
