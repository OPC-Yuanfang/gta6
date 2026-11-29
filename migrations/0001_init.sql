-- Gta6's own D1 schema (migration 0001): sign-in sessions, the Pro cloud
-- sync profile, subscription state, the contact inbox, the site's event log
-- and the applied-webhook log. Applied with:
--   npx wrangler d1 migrations apply DB --env preview --remote
--   npx wrangler d1 migrations apply DB --env production --remote
-- The four contract tables keep exactly the columns the backend contract
-- declares; auth_sessions carries one extra column, email, because the
-- contract's GET /api/auth/me response includes the signed-in address.

CREATE TABLE IF NOT EXISTS auth_sessions (
  session_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  google_sub TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  device_label TEXT NOT NULL DEFAULT 'web'
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_google_sub ON auth_sessions (google_sub);

CREATE TABLE IF NOT EXISTS user_sync_profiles (
  user_id TEXT PRIMARY KEY,
  progress_json TEXT,
  device_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS subscription_state (
  user_id TEXT PRIMARY KEY,
  plan TEXT,
  status TEXT,
  renewal_at TEXT
);

CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at);

-- One webhook application per Stripe event id: a redelivered event must not
-- grant or cancel twice.
CREATE TABLE IF NOT EXISTS shipsite_applied_webhooks (
  event_id TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);
