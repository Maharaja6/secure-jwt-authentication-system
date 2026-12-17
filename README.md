# SecureAuth — JWT Authentication System

A full-stack authentication application built with React, FastAPI, JWT, bcrypt/Passlib, Axios and a MySQL-compatible database (TiDB Cloud).

## Features

- User registration with username/password validation
- bcrypt password hashing
- JWT access tokens returned by the login API
- Protected `/profile` and `/auth/session` endpoints using `Authorization: Bearer <token>`
- Parameterized SQL queries and duplicate-username handling
- Environment-based configuration and verified TLS for remote MySQL-compatible databases
- CORS restricted to configured frontend origins
- Basic registration/login rate limits

## Project structure

```text
SecureAuth/
├── backend/
│   ├── auth.py
│   ├── config.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   └── ...
│   └── .env.example
└── README.md
```

## Backend setup (Windows)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` with your database and JWT settings. Generate a JWT secret:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Run the backend from the `backend` folder:

```powershell
uvicorn main:app --reload
```

API docs: `http://127.0.0.1:8000/docs`

## Frontend setup

Open another terminal:

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Set `VITE_API_URL` in `frontend/.env` to `http://127.0.0.1:8000` for local development.

## Backend environment variables

Configure these in `backend/.env` locally and in Render's Environment settings:

- `JWT_SECRET_KEY`: a random secret with at least 32 characters.
- `JWT_ISSUER=secureauth-api`
- `JWT_AUDIENCE=secureauth-web`
- `ACCESS_TOKEN_EXPIRE_MINUTES=30`
- `DB_HOST`: TiDB Cloud public endpoint.
- `DB_PORT=4000` for the TiDB Cloud instance.
- `DB_USER`, `DB_PASSWORD`: TiDB credentials.
- `DB_NAME=secureauth`: use the separate SecureAuth database, not the Student Management database.
- `DB_SSL_CA`: path to the TiDB CA certificate file.
- `FRONTEND_ORIGINS`: exact deployed frontend origin, for example `https://your-app.vercel.app`.

For Render, add the TiDB CA certificate as a Secret File and set `DB_SSL_CA` to the mounted file path shown by Render. Do not commit database credentials, `.env`, or private keys. The public CA certificate is not a password, but keep the `certs/` directory ignored by Git and configure the Render Secret File separately.

## Authentication flow

1. React sends registration data to `POST /register`.
2. FastAPI validates the data, hashes the password with bcrypt and stores the hash in the `users` table.
3. React sends username/password to `POST /login` as form-encoded data.
4. FastAPI verifies the submitted password against the stored hash.
5. On success, FastAPI returns `access_token`, `token_type` and `username` as JSON.
6. The frontend stores the token in `sessionStorage`.
7. Axios adds `Authorization: Bearer <token>` to API requests.
8. FastAPI's OAuth2 Bearer dependency extracts and verifies the JWT before returning protected data.
9. Logout removes the token from the browser's `sessionStorage`.

This project uses an explicit Bearer Authorization header rather than an automatically attached authentication cookie. Therefore, it does not use a CSRF cookie/token flow. Keep the token out of URLs and never log it. `sessionStorage` limits persistence to the current browser tab session, but JavaScript can access it; protect the frontend against XSS and use HTTPS.

## API endpoints

- `POST /register` — create a user account (JSON body).
- `POST /login` — verify credentials and return a JWT (form-urlencoded body).
- `GET /auth/session` — return the current authenticated username.
- `GET /profile` — protected profile endpoint.
- `GET /health` — database connectivity check.

## Deployment notes

- Render backend start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Render build command: `pip install -r requirements.txt`
- Render Python version: `3.12.11`
- Vercel frontend environment variable: `VITE_API_URL=https://secure-jwt-authentication-system-backend.onrender.com`
- Render `FRONTEND_ORIGINS` must contain the exact Vercel frontend origin, with no trailing slash.
- Keep the database set to the TiDB `secureauth` database. Do not change the Student Management database.
- If you change `VITE_API_URL`, redeploy the Vercel frontend so the build picks up the new value.

## Important limitations

- Logout removes the token from this browser; because JWTs are stateless, a copied token remains valid until its expiry. This implementation does not include a server-side token revocation list.
- The included SlowAPI limits are stored in process memory and are suitable only as a basic single-instance safeguard, not as a distributed rate limiter.
- This is an educational authentication project; review it before using it for sensitive production accounts.
