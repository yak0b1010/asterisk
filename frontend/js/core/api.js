// @ts-check
import { LOGIN_PAGE } from "./config.js";
import { clearSession, getToken, goTo } from "./session.js";

/** Same-origin by default (nginx proxies /api). Override with <meta name="api-base" content="http://host:5000">. */
const API_BASE = document.querySelector('meta[name="api-base"]')?.getAttribute("content") ?? "";

export class ApiError extends Error {
  /** @param {string} message @param {number} [status] 0 = network failure */
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * @param {string} path  e.g. "/users" (the "/api" prefix is added here)
 * @param {{method?: string, body?: any, headers?: Record<string,string>, auth?: boolean}} [options]
 * @returns {Promise<any>} parsed JSON, or text for non-JSON responses (e.g. CSV)
 */
export async function api(path, { method = "GET", body, headers = {}, auth = true } = {}) {
  const requestHeaders = { ...headers };
  const token = getToken();
  if (auth && token) requestHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined) requestHeaders["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(`Cannot reach the API at ${API_BASE || "this site"}. Check the frontend proxy and backend containers.`);
  }

  // A 401 on an authenticated call means the session ended. On the login call it just means
  // "wrong credentials", so it falls through to the normal error below and is shown to the user.
  if (res.status === 401 && auth) {
    clearSession();
    goTo(LOGIN_PAGE);
    throw new ApiError("Session expired. Please sign in again.", 401);
  }

  if (!res.ok) {
    let detail = "";
    try {
      const err = await res.json();
      detail = err.error || err.message || JSON.stringify(err);
    } catch {
      detail = res.statusText;
    }
    throw new ApiError(detail || `Request failed (${res.status})`, res.status);
  }

  const type = res.headers.get("content-type") || "";
  return type.includes("application/json") ? res.json() : res.text();
}

export const get = (/** @type {string} */ path) => api(path);
export const post = (/** @type {string} */ path, /** @type {any} */ body) => api(path, { method: "POST", body });
export const put = (/** @type {string} */ path, /** @type {any} */ body) => api(path, { method: "PUT", body });
export const del = (/** @type {string} */ path) => api(path, { method: "DELETE" });

/** Path segment for ids that may contain special characters. */
export const seg = encodeURIComponent;

/** @type {Promise<{ok: boolean, error?: string}> | null} */
let health = null;

/** Backend reachability, checked once per page load and shared by the shell and the dashboard. */
export function checkHealth() {
  health ??= api("/health", { auth: false }).then(
    () => ({ ok: true }),
    (/** @type {Error} */ err) => ({ ok: false, error: err.message }),
  );
  return health;
}
