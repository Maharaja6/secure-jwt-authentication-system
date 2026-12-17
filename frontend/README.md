# SecureAuth Frontend

React + Vite frontend for the SecureAuth FastAPI backend.

## Setup

```bash
npm install
```

Create `.env` from `.env.example` and set `VITE_API_URL` to the backend origin.

```bash
npm run dev
```

The frontend receives a JWT from `POST /login`, keeps it in `sessionStorage`, and Axios sends it in the `Authorization: Bearer <token>` header. Protected requests use this header-based authentication flow.
