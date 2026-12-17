# SecureAuth frontend

React + Vite client for the SecureAuth API.

## Local development

1. Install Node.js 20.19+ or 22.12+.
2. Copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:8000`.
3. Run `npm install`.
4. Run `npm run dev`.

The browser uses an HttpOnly access-token cookie. Axios sends credentials and adds the readable CSRF cookie as `X-CSRF-Token` for state-changing requests.
