// API client behaviour with a stubbed fetch/localStorage. No browser needed.
import assert from "node:assert/strict";

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document = { querySelector: () => null };
globalThis.window = { location: { href: "" } };

const json = (data, status = 200) => ({ ok: status < 400, status, statusText: "x", headers: { get: () => "application/json" }, json: async () => data, text: async () => JSON.stringify(data) });
let last;
const respond = (res) => { globalThis.fetch = async (url, init) => { last = { url, ...init }; if (res instanceof Error) throw res; return res; }; };

const { api, post, seg, ApiError } = await import("../js/core/api.js");

// Bearer token and JSON body.
store.set("token", "abc");
respond(json({ ok: 1 }));
assert.deepEqual(await post("/users", { a: 1 }), { ok: 1 });
assert.equal(last.url, "/api/users");
assert.equal(last.headers.Authorization, "Bearer abc");
assert.equal(last.headers["Content-Type"], "application/json");
assert.equal(last.body, '{"a":1}');

// Wrong password on login: the server's message reaches the caller; no redirect, session untouched.
respond(json({ error: "invalid credentials" }, 401));
await assert.rejects(api("/auth/login", { method: "POST", body: {}, auth: false }), (e) => e instanceof ApiError && e.status === 401 && e.message === "invalid credentials");
assert.equal(window.location.href, "", "failed login must not redirect");
assert.equal(store.get("token"), "abc");

// 401 on an authenticated call: session cleared and sent to the login page.
respond(json({ error: "expired" }, 401));
await assert.rejects(api("/users"), /Session expired/);
assert.equal(window.location.href, "index.html");
assert.equal(store.has("token"), false);

// Other errors keep the server's text; plain-text errors fall back to the status text.
respond(json({ message: "mailbox already exists" }, 409));
await assert.rejects(api("/voicemail"), /mailbox already exists/);
respond({ ok: false, status: 500, statusText: "Internal Server Error", headers: { get: () => "text/html" }, json: async () => { throw new Error("no json"); } });
await assert.rejects(api("/x"), /Internal Server Error/);

// Network failure is a status-0 ApiError with a helpful message.
respond(new TypeError("fetch failed"));
await assert.rejects(api("/x"), (e) => e.status === 0 && /Cannot reach the API/.test(e.message));

// Non-JSON success (CSV export) comes back as text.
respond({ ok: true, status: 200, headers: { get: () => "text/csv" }, text: async () => "a,b\n1,2\n" });
assert.equal(await api("/cdr/export"), "a,b\n1,2\n");

assert.equal(seg("q-'support/1"), "q-'support%2F1");
console.log("PASS: api client sends auth, surfaces login errors, expires sessions, parses errors/CSV");
