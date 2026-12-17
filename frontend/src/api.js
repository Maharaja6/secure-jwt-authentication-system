import axios from "axios";

let csrfToken = "";
let csrfBootstrapPromise = null;

export function setCsrfToken(value) {
  csrfToken = value || "";
}

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  withCredentials: true,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

/**
 * Get the CSRF token that belongs to the browser's current CSRF cookie.
 * A shared promise prevents duplicate bootstrap requests (including the
 * extra effect invocation made by React StrictMode in development).
 */
export async function ensureCsrfToken({ refresh = false } = {}) {
  if (csrfToken && !refresh) return csrfToken;
  if (csrfBootstrapPromise) return csrfBootstrapPromise;

  csrfBootstrapPromise = API.get("/auth/csrf")
    .then(({ data }) => {
      if (!data?.csrf_token) {
        throw new Error("The server did not provide a CSRF token.");
      }
      setCsrfToken(data.csrf_token);
      return data.csrf_token;
    })
    .finally(() => {
      csrfBootstrapPromise = null;
    });

  return csrfBootstrapPromise;
}

const mutatingMethods = new Set(["post", "put", "patch", "delete"]);

API.interceptors.request.use(async (config) => {
  if (mutatingMethods.has(config.method?.toLowerCase())) {
    await ensureCsrfToken();
    config.headers = config.headers || {};
    config.headers["X-CSRF-Token"] = csrfToken;
  }
  return config;
});

// Recover once from a stale/mismatched CSRF token without asking the user
// to reload the page. The bootstrap endpoint returns the token matching
// the cookie currently held by the browser.
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const detail = error.response?.data?.detail;
    const isCsrfFailure =
      error.response?.status === 403 &&
      typeof detail === "string" &&
      detail.toLowerCase().includes("csrf") &&
      originalRequest &&
      !originalRequest._csrfRetried;

    if (!isCsrfFailure) throw error;

    originalRequest._csrfRetried = true;
    setCsrfToken("");
    await ensureCsrfToken({ refresh: true });
    originalRequest.headers = originalRequest.headers || {};
    originalRequest.headers["X-CSRF-Token"] = csrfToken;
    return API.request(originalRequest);
  },
);

export default API;
