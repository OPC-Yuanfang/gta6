// Gta6's own API: Google sign-in sessions, cloud sync, the contact form,
// Waffo checkout/portal/webhook (backend/payments.mjs) and the site's event log. Every route the
// plan's backend contract declares lives here; worker.mjs calls handleApi()
// before serving assets and wraps the answer in the site's transport headers.
// The store is the site's own D1 database (binding DB). Where the owner has
// not connected a service yet (Google sign-in, Waffo), a browser navigation
// gets an honest human page — never raw JSON — and an API client gets a
// small JSON error; nothing pretends success.

import {
  handlePayStatus,
  handlePayPlan,
  handlePayCheckout,
  handlePayReturn,
  handlePayWebhook,
  handlePayPortal,
} from "./payments.mjs";

const SESSION_COOKIE = "gta6_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days; matches the session expiry column
const SYNC_DEVICE_LIMIT = 10;
const SYNC_PROFILE_MAX_BYTES = 100 * 1024;
const CONTACT_WINDOW_MS = 10 * 60 * 1000;
const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- small helpers ----------

function nowIso() {
  return new Date().toISOString();
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders },
  });
}

function methodNotAllowed() {
  return json({ error: "method_not_allowed" }, 405);
}

function esc(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// A small honest page in the site's own look for the backend addresses a
// visitor can open (checkout, portal, sign-in): a title, a sentence, and the
// way back — never raw JSON or a stack trace.
function noticePage(title, message, status, links = [["Back to the map", "/"], ["Pricing", "/pricing/"]]) {
  const linkHtml = links.map(([label, href]) => `<a href="${esc(href)}">${esc(label)}</a>`).join("");
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — Gta6</title>
<style>
  body { margin: 0; background: #131a26; color: #eef2f9; font: 16px/1.6 "Hanken Grotesk", system-ui, sans-serif; }
  main { max-width: 34rem; margin: 0 auto; padding: 4rem 1.5rem; }
  h1 { font-family: "Chakra Petch", system-ui, sans-serif; font-size: 2rem; font-weight: 600; color: #ff5c8a; margin: 0 0 0.75rem; }
  p { margin: 0 0 1.25rem; color: #b8c2d4; }
  a { display: inline-block; margin-right: 1rem; color: #ff5c8a; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
</style>
</head>
<body>
<main>
<h1>${esc(title)}</h1>
<p>${esc(message)}</p>
<p>${linkHtml}</p>
</main>
</body>
</html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

function getCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

function sessionCookie(sessionId) {
  return `${SESSION_COOKIE}=${sessionId}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
}

function clearedSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

function wantsHtml(request) {
  return (request.headers.get("Accept") ?? "").includes("text/html");
}

function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") ?? "unknown";
}

function hex(count) {
  const bytes = new Uint8Array(count);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmacHex(secret, payload) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacBase64Url(secret, payload) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  let bin = "";
  for (const b of new Uint8Array(sig)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function stringToBase64Url(value) {
  const bytes = new TextEncoder().encode(value);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToString(value) {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

// Sliding-window rate limits the Worker holds itself (contact form, sign-in
// starts, the event route). Keys prune themselves once their window is over.
const rateBuckets = new Map();
function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const hits = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    rateBuckets.set(key, hits);
    return false;
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      if (v.every((t) => now - t >= windowMs)) rateBuckets.delete(k);
    }
  }
  return true;
}

function sanitizeReturn(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return "";
  return value.slice(0, 300);
}

function deviceLabelFromRequest(request) {
  const ua = (request.headers.get("User-Agent") ?? "web").trim();
  return ((ua.split(/\s+/)[0] ?? "web") || "web").slice(0, 60);
}

function requireDb(env) {
  return env.DB ?? null;
}

async function setSubscriptionState(db, userId, plan, status, renewalAt) {
  await db
    .prepare("INSERT INTO subscription_state (user_id, plan, status, renewal_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET plan = excluded.plan, status = excluded.status, renewal_at = excluded.renewal_at")
    .bind(userId, plan, status, renewalAt)
    .run();
}

async function countDevices(db, userId) {
  const row = await db.prepare("SELECT COUNT(DISTINCT device_label) AS n FROM auth_sessions WHERE user_id = ? AND expires_at > ?").bind(userId, nowIso()).first();
  return Math.max(row?.n ?? 0, 1);
}

async function distinctDevices(db, userId) {
  const rows = await db.prepare("SELECT DISTINCT device_label FROM auth_sessions WHERE user_id = ? AND expires_at > ?").bind(userId, nowIso()).all();
  return (rows?.results ?? []).map((r) => r.device_label);
}

// ---------- sessions ----------

async function readSession(env, request) {
  const sid = getCookie(request, SESSION_COOKIE);
  if (!sid || !env.DB) return null;
  const row = await env.DB.prepare("SELECT session_id, user_id, google_sub, email, expires_at, device_label FROM auth_sessions WHERE session_id = ?").bind(sid).first();
  if (!row) return null;
  if (row.expires_at && row.expires_at <= nowIso()) {
    await env.DB.prepare("DELETE FROM auth_sessions WHERE session_id = ?").bind(sid).run();
    return null;
  }
  return row;
}

async function signedState(env, returnTo) {
  const payload = stringToBase64Url(JSON.stringify({ n: hex(16), exp: Date.now() + 10 * 60 * 1000, r: returnTo ?? "" }));
  const sig = await hmacBase64Url(String(env.GOOGLE_CLIENT_SECRET ?? ""), payload);
  return `${payload}.${sig}`;
}

async function readState(env, state) {
  if (!state || !state.includes(".")) return null;
  const [payload, sig] = state.split(".");
  const expected = await hmacBase64Url(String(env.GOOGLE_CLIENT_SECRET ?? ""), payload);
  if (!timingSafeEqual(sig, expected)) return null;
  let data;
  try {
    data = JSON.parse(base64UrlToString(payload));
  } catch {
    return null;
  }
  if (!data || typeof data.exp !== "number" || data.exp < Date.now()) return null;
  return data;
}

function googleConnected(env) {
  return Boolean(String(env.GOOGLE_CLIENT_ID ?? "").trim() && String(env.GOOGLE_CLIENT_SECRET ?? "").trim());
}

// ---------- auth routes ----------

async function handleAuthStart(request, env, url) {
  if (!rateLimit(`auth:${clientIp(request)}`, 10, 60_000)) return json({ error: "rate_limited" }, 429);
  if (!googleConnected(env)) {
    const message = "Google sign-in is not connected yet. The site owner saves the Google client id and secret, and then this button signs you in. The map and checklists keep working meanwhile — your progress stays in this browser.";
    return wantsHtml(request)
      ? noticePage("Sign-in is not connected yet", message, 503, [["Back to the map", "/"]])
      : json({ error: "google_not_connected" }, 503);
  }
  const state = await signedState(env, sanitizeReturn(url.searchParams.get("return")));
  const google = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  google.searchParams.set("client_id", String(env.GOOGLE_CLIENT_ID));
  google.searchParams.set("redirect_uri", `${url.origin}/api/auth/google/callback`);
  google.searchParams.set("response_type", "code");
  google.searchParams.set("scope", "openid email profile");
  google.searchParams.set("state", state);
  return Response.redirect(google.toString(), 302);
}

function parseJwtClaims(jwt) {
  const parts = String(jwt).split(".");
  if (parts.length < 2) return null;
  try {
    return JSON.parse(base64UrlToString(parts[1]));
  } catch {
    return null;
  }
}

async function handleAuthCallback(request, env, url) {
  if (!rateLimit(`auth:${clientIp(request)}`, 10, 60_000)) {
    return noticePage("Too many attempts", "Sign-in tried to start too often in a minute. Wait a moment and press Sign in again.", 429, [["Back to the map", "/"]]);
  }
  if (!googleConnected(env)) {
    return noticePage("Sign-in is not connected yet", "Google sign-in is not connected yet. The map and checklists keep working meanwhile — your progress stays in this browser.", 503, [["Back to the map", "/"]]);
  }
  const db = requireDb(env);
  if (!db) return noticePage("Sign-in is unavailable right now", "The site's database is not reachable. Try again in a minute.", 500, [["Back to the map", "/"]]);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code) return noticePage("Sign-in was cancelled", "Nothing was signed in. Back to the map — your progress in this browser is untouched.", 400, [["Back to the map", "/"]]);
  const stateData = await readState(env, state);
  if (!stateData) return noticePage("That sign-in link expired", "Sign-in links live for ten minutes. Start again from the Sign in button.", 400, [["Back to the map", "/"]]);
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: String(env.GOOGLE_CLIENT_ID),
      client_secret: String(env.GOOGLE_CLIENT_SECRET),
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  const token = await tokenResponse.json().catch(() => null);
  if (!tokenResponse.ok || !token?.id_token) {
    return noticePage("Google did not confirm the sign-in", "The sign-in exchange failed. Nothing changed on this device — try again from the Sign in button.", 502, [["Back to the map", "/"]]);
  }
  const claims = parseJwtClaims(token.id_token);
  if (!claims?.sub) {
    return noticePage("Google did not confirm the sign-in", "The sign-in exchange failed. Nothing changed on this device — try again from the Sign in button.", 502, [["Back to the map", "/"]]);
  }
  // A Google sub the account has not used yet gets a new user id; a
  // returning one reuses its id, so both sessions see the same synced profile.
  const existing = await db.prepare("SELECT user_id FROM auth_sessions WHERE google_sub = ? ORDER BY created_at DESC LIMIT 1").bind(String(claims.sub)).first();
  const userId = existing?.user_id ?? `usr_${hex(6)}`;
  const sessionId = `sess_${hex(24)}`;
  const now = new Date();
  await db
    .prepare("INSERT INTO auth_sessions (session_id, user_id, google_sub, email, created_at, expires_at, device_label) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(sessionId, userId, String(claims.sub), String(claims.email ?? ""), now.toISOString(), new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString(), deviceLabelFromRequest(request))
    .run();
  const target = new URL(sanitizeReturn(stateData.r) || "/", url.origin);
  return new Response(null, { status: 303, headers: { Location: target.toString(), "Set-Cookie": sessionCookie(sessionId) } });
}

async function handleAuthMe(request, env) {
  const session = await readSession(env, request);
  if (!session) return json({ error: "no_session" }, 401);
  const db = requireDb(env);
  if (!db) return json({ error: "storage_unavailable" }, 500);
  const state = await db.prepare("SELECT plan, status FROM subscription_state WHERE user_id = ?").bind(session.user_id).first();
  const deviceCount = await countDevices(db, session.user_id);
  return json({
    user_id: session.user_id,
    email: session.email ?? "",
    subscription: state && state.status === "active" && state.plan ? state.plan : "free",
    device_count: deviceCount,
  });
}

async function handleLogout(request, env) {
  const sid = getCookie(request, SESSION_COOKIE);
  const db = requireDb(env);
  if (db && sid) await db.prepare("DELETE FROM auth_sessions WHERE session_id = ?").bind(sid).run();
  return json({ ok: true }, 200, { "Set-Cookie": clearedSessionCookie() });
}

// ---------- cloud sync ----------

async function requirePro(env, request) {
  const session = await readSession(env, request);
  if (!session) return { session: null, guard: json({ error: "no_session" }, 401) };
  const db = requireDb(env);
  if (!db) return { session: null, guard: json({ error: "storage_unavailable" }, 500) };
  const state = await db.prepare("SELECT plan, status FROM subscription_state WHERE user_id = ?").bind(session.user_id).first();
  if (!state || state.status !== "active") return { session: null, guard: json({ error: "not_pro" }, 403) };
  return { session, db, guard: null };
}

async function handleSyncGet(request, env) {
  const { session, db, guard } = await requirePro(env, request);
  if (guard) return guard;
  const profile = (await db.prepare("SELECT progress_json, device_count, updated_at FROM user_sync_profiles WHERE user_id = ?").bind(session.user_id).first()) ?? {};
  let progress = {};
  try {
    progress = JSON.parse(profile.progress_json ?? "{}");
  } catch {
    progress = {};
  }
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) progress = {};
  return json({ progress_json: progress, device_count: await countDevices(db, session.user_id), updated_at: profile.updated_at ?? "" });
}

async function handleSyncPut(request, env) {
  const { session, db, guard } = await requirePro(env, request);
  if (guard) return guard;
  const raw = await request.text();
  if (raw.length > SYNC_PROFILE_MAX_BYTES) return json({ error: "payload_too_large" }, 413);
  let body;
  try {
    body = JSON.parse(raw || "{}");
  } catch {
    return json({ error: "validation_failed" }, 400);
  }
  const progress = body?.progress_json;
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) return json({ error: "validation_failed" }, 400);
  const incomingUpdated = typeof body.updated_at === "string" && body.updated_at.length <= 40 ? body.updated_at : nowIso();
  const existing = await db.prepare("SELECT updated_at FROM user_sync_profiles WHERE user_id = ?").bind(session.user_id).first();
  if (existing?.updated_at) {
    const server = Date.parse(existing.updated_at);
    const incoming = Date.parse(incomingUpdated);
    if (!Number.isNaN(server) && !Number.isNaN(incoming) && server > incoming) {
      return json({ error: "conflict", updated_at: existing.updated_at }, 409);
    }
  }
  // Device registration: a label the account has not used yet counts as a
  // new device; the eleventh one is refused with device_limit.
  const incomingLabel = typeof body.device_label === "string" && body.device_label.trim() ? body.device_label.trim().slice(0, 60) : null;
  const labels = await distinctDevices(db, session.user_id);
  if (incomingLabel && incomingLabel !== session.device_label && !labels.includes(incomingLabel) && labels.length >= SYNC_DEVICE_LIMIT) {
    return json({ error: "device_limit" }, 409);
  }
  if (incomingLabel && incomingLabel !== session.device_label) {
    await db.prepare("UPDATE auth_sessions SET device_label = ? WHERE session_id = ?").bind(incomingLabel, session.session_id).run();
  }
  const deviceCount = Math.max((await distinctDevices(db, session.user_id)).length, 1);
  await db
    .prepare("INSERT INTO user_sync_profiles (user_id, progress_json, device_count, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json, device_count = excluded.device_count, updated_at = excluded.updated_at")
    .bind(session.user_id, JSON.stringify(progress), deviceCount, incomingUpdated)
    .run();
  return json({ ok: true, device_count: deviceCount, updated_at: incomingUpdated });
}

// ---------- contact + events ----------

async function handleContact(request, env) {
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  if (!rateLimit(qaVisit ? `contact:qa:${qaVisit}` : `contact:${clientIp(request)}`, 5, CONTACT_WINDOW_MS)) return json({ error: "rate_limited" }, 429);
  const db = requireDb(env);
  if (!db) return json({ error: "storage_unavailable" }, 500);
  const type = request.headers.get("Content-Type") ?? "";
  let payload = null;
  if (type.includes("application/json")) {
    payload = await request.json().catch(() => null);
  } else {
    payload = await request.formData().then((form) => Object.fromEntries(form)).catch(() => null);
  }
  if (!payload || typeof payload !== "object") return json({ error: "validation_failed" }, 400);
  const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 200) : "";
  const email = typeof payload.email === "string" ? payload.email.trim().slice(0, 320) : "";
  const message = typeof payload.message === "string" ? payload.message.trim().slice(0, 5000) : "";
  if (!email || !EMAIL_RE.test(email) || !message) return json({ error: "validation_failed" }, 400);
  // The inbox contract's row shape: id ("msg_" + hex), the page the message
  // was sent from, the whole message as one JSON payload, created_at. The
  // Studio inbox reads this table; rows in another shape never reach it.
  const path = typeof payload.path === "string" && payload.path.startsWith("/") && payload.path.length <= 200 ? payload.path : "/contact/";
  await db
    .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
    .bind(`msg_${hex(8)}`, path, JSON.stringify({ name, email, message }), nowIso())
    .run();
  return json({ ok: true });
}

async function recordStoreEvent(db, name, props) {
  await db.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at) VALUES (?, ?, ?, ?, ?)").bind(`evt_${hex(8)}`, name, "/api/pay/webhook", JSON.stringify(props), nowIso()).run();
}

async function handleEvents(request, env) {
  // Rate limit per visitor: QA's x-shipsite-qa-visit header when present,
  // the visitor IP otherwise.
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  if (!rateLimit(qaVisit ? `events:qa:${qaVisit}` : `events:${clientIp(request)}`, 240, 60_000)) return json({ error: "rate_limited" }, 429);
  // The beacon is fire-and-forget: a visitor's page must never see an error
  // because analytics storage is missing (D1 not bound yet — the account is
  // at its database limit) or a write failed. The route still answers 202.
  const db = requireDb(env);
  if (!db) return json({ ok: true, stored: false }, 202);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "validation_failed" }, 400);
  const name = typeof body.name === "string" ? body.name : "";
  if (!EVENT_NAME_RE.test(name)) return json({ error: "validation_failed" }, 400);
  const path = typeof body.path === "string" && body.path.startsWith("/") && body.path.length <= 200 ? body.path : "/";
  let props = "{}";
  if (body.props !== undefined && body.props !== null) {
    if (typeof body.props !== "object" || Array.isArray(body.props)) return json({ error: "validation_failed" }, 400);
    props = JSON.stringify(body.props).slice(0, 2000);
  }
  try {
    await db.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at) VALUES (?, ?, ?, ?, ?)").bind(`evt_${hex(8)}`, name, path, props, nowIso()).run();
    // Rows older than 90 days leave the log; the cleanup rides along with a
    // rare insert rather than costing every request a second statement.
    if (Math.random() < 0.02) {
      await db.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?").bind(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString()).run();
    }
  } catch (error) {
    console.error(`events-store-failed: ${error?.message ?? error}`);
    return json({ ok: true, stored: false }, 202);
  }
  return json({ ok: true, stored: true });
}

// Conversion measurement: the week's real tool-use count, read straight from
// the site's own event log. The pricing page shows it beside the offer and
// hides it on a zero — never a placeholder. Read-only; no-store so a number
// shown to a visitor is the number in the log.
async function handleStats(request, env) {
  const db = requireDb(env);
  if (!db) return json({ tool_sessions_7d: null }, 200, { "cache-control": "no-store" });
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  try {
    const row = await db.prepare("SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'tool_used' AND occurred_at >= ?").bind(since).first();
    return json({ tool_sessions_7d: Number(row?.n ?? 0) }, 200);
  } catch (error) {
    // Not migrated yet (or the log is briefly unavailable): no number, never a 5xx.
    console.error(`stats-read-failed: ${error?.message ?? error}`);
    return json({ tool_sessions_7d: null }, 200, { "cache-control": "no-store" });
  }
}

// ---------- payments (Waffo) ----------

// backend/payments.mjs is the whole payment channel: the plans contract
// (free + Insider $9.99 a year), checkout on Waffo's hosted page, the return
// page that activates the plan, the webhook that keeps subscription state
// current, /api/pay/plan (the contract read) and /api/pay/status. The
// handlers take this file's helpers so their answers keep the shapes the
// rest of the site uses: sessions, subscription state, the event log.

const payHelpers = {
  json,
  noticePage,
  wantsHtml,
  readSession,
  requireDb,
  setSubscriptionState,
  nowIso,
  // payments.mjs addresses the event log by env so it works wherever it is
  // imported; this file's own logger takes the resolved database handle.
  recordStoreEvent: (env, name, props) => {
    const db = requireDb(env);
    return db ? recordStoreEvent(db, name, props) : undefined;
  },
};

// ---------- dispatch ----------

export async function handleApi(request, env, url) {
  let route = url.pathname.slice("/api".length);
  if (route.startsWith("/")) route = route.slice(1);
  try {
    switch (route) {
      case "auth/google/start":
        return request.method === "GET" || request.method === "HEAD" ? handleAuthStart(request, env, url) : methodNotAllowed();
      case "auth/google/callback":
        return request.method === "GET" ? handleAuthCallback(request, env, url) : methodNotAllowed();
      case "auth/me":
        return request.method === "GET" ? handleAuthMe(request, env) : methodNotAllowed();
      case "auth/logout":
        return request.method === "POST" ? handleLogout(request, env) : methodNotAllowed();
      case "sync":
        if (request.method === "GET") return handleSyncGet(request, env);
        if (request.method === "PUT") return handleSyncPut(request, env);
        return methodNotAllowed();
      case "contact":
      case "_site/contact":
        return request.method === "POST" ? handleContact(request, env) : methodNotAllowed();
      case "_site/events":
        return request.method === "POST" ? handleEvents(request, env) : methodNotAllowed();
      case "_site/stats":
        return request.method === "GET" ? handleStats(request, env) : methodNotAllowed();
      case "pay/status":
        return request.method === "GET" ? handlePayStatus(request, env, url, payHelpers) : methodNotAllowed();
      case "pay/checkout":
        return request.method === "GET" ? handlePayCheckout(request, env, url, payHelpers) : methodNotAllowed();
      case "pay/return":
        return request.method === "GET" ? handlePayReturn(request, env, url, payHelpers) : methodNotAllowed();
      case "pay/webhook":
        return request.method === "POST" ? handlePayWebhook(request, env, url, payHelpers) : methodNotAllowed();
      case "pay/plan":
        return request.method === "GET" ? handlePayPlan(request, env, url, payHelpers) : methodNotAllowed();
      case "pay/portal":
        return request.method === "GET" ? handlePayPortal(request, env, url, payHelpers) : methodNotAllowed();
      default:
        return null;
    }
  } catch (error) {
    console.error(`api-error:${route}: ${error?.message ?? error}`);
    return json({ error: "internal_error" }, 500);
  }
}
