# SecureAuth — source audit and revision notes

Audit basis: the uploaded `jwt-auth-project - MySQL - Copy.zip`, including its backend Python files, frontend React/CSS files, package metadata, README and screenshots folder. The revision preserves the React + FastAPI + MySQL direction.

## Findings in the uploaded version

| Area / file | Finding | Action in revised project |
|---|---|---|
| `backend/auth.py` | JWT signing key was hardcoded in source. | Read a minimum-32-character secret from `JWT_SECRET_KEY`; validate issuer, audience, expiry and subject. |
| `backend/auth.py` | Token was accepted from the frontend's bearer header and was persisted by the frontend in `localStorage`. | Browser session now uses an `HttpOnly` access-token cookie; JavaScript does not read or store the JWT. |
| `backend/auth.py`, `backend/main.py` | No CSRF defence for cookie-authenticated state-changing requests. | Added a CSRF bootstrap endpoint and double-submit cookie/header validation for registration, login and logout. |
| `backend/models.py` | Username and password had no useful length/character validation. | Added username format/length rules and password length/complexity/72-byte checks. |
| `backend/database.py` | Cursor/connection cleanup was not protected by `finally`; an exception could leave resources open. | Centralized cursor lifecycle, rollback on failure and guaranteed close. |
| `backend/main.py` | Duplicate registration could surface as an unhandled MySQL exception. | Return HTTP 409 for duplicate usernames; handle database availability errors. |
| `backend/main.py` | CORS origins were hardcoded in application logic. | Read exact allowed origins from `FRONTEND_ORIGINS`. |
| `backend/main.py` | No health endpoint or session bootstrap endpoint. | Added `/health`, `/auth/csrf` and `/auth/session`. |
| `backend/main.py` | No request throttling on account creation or login. | Added basic per-process limits through SlowAPI. See limitation below. |
| `frontend/src/api.js` | API URL was hardcoded to the production Render backend. | Read `VITE_API_URL`, defaulting to local FastAPI for development; enable credentials and CSRF header. |
| `frontend/src/App.jsx` | Presence of a `localStorage` token was treated as logged-in state. | Verify the server session before showing the dashboard. |
| `frontend/src/Login.jsx`, `Register.jsx` | Click-only submission, weak client-side validation and generic alert behaviour. | Added semantic forms, Enter-key submission, accessible password visibility control, validation and inline feedback. |
| `frontend/src/Dashboard.jsx` | UI stated SQLite even though the backend used MySQL; security claims were static. | Corrected database label and made verification state depend on the protected API response. |
| `frontend/src/Profile.jsx` | Placeholder component was not used. | Removed from the revised project. |
| `frontend/index.html` | Browser title remained `frontend`. | Added SecureAuth title and description metadata. |
| Root README | Setup omitted environment-variable configuration and described outdated implementation details. | Replaced with local setup, deployment configuration, auth flow and verification checklist. |

## Good practices already present in the uploaded version

- SQL statements used parameter placeholders rather than string concatenation.
- Passwords were hashed with bcrypt rather than stored as plain text.
- JWT expiry was already included.
- The login endpoint used FastAPI's OAuth2 form parser.
- CORS already listed explicit frontend origins and enabled credentials.
- Frontend API calls were separated into an Axios client module.

These have been retained or strengthened where appropriate.

## Verification performed for this revision

- Python source compilation: passed (`python -m compileall`).
- Frontend JSX/JavaScript syntax parsing: passed for all source files using the installed TypeScript transpiler.
- CSS brace-balance check: passed.
- Frontend production build: not run. The environment could not download the Vite package from the npm registry, and the project dependencies were not present locally. Run `npm ci` and `npm run build` on your machine after extracting the ZIP.
- Backend runtime/API tests: not run. This environment does not have the MySQL connector and runtime dependencies installed, and it does not have your MySQL credentials. Install `backend/requirements.txt`, configure `.env`, and run the verification checklist in the main README.
- Live deployment: not changed or tested. The ZIP is a local project revision; it does not modify your existing Render deployment.

## Important deployment limitations

- The SlowAPI limits use process memory. They are a useful basic safeguard for a single-process demo, but not a shared limiter across multiple workers or instances. Use Redis-backed limiting or an edge/WAF rule for a scaled production deployment.
- Cookie authentication requires HTTPS and `COOKIE_SECURE=true` in production. Configure `FRONTEND_ORIGINS` to the exact frontend origin. The included default allows localhost and the frontend URL from the original README.
- The JWT signing secret must be newly generated and configured in the hosting dashboard. Rotating it invalidates previously issued tokens. If a real secret was committed in Git, rotate it and consider cleaning the Git history separately.
- Logout clears the browser cookies. It does not maintain a server-side JWT revocation list; a copied token remains usable until its short expiry. For higher-assurance production logout, add token revocation or refresh-token rotation backed by persistent storage.
- The revised registration policy requires a password of at least 10 characters with lowercase, uppercase and numeric characters. Existing accounts can still sign in with their previous passwords.

## Files in this revision

The complete revised project is in this folder. The root `README.md` contains setup instructions; this report explains why the source was changed.
