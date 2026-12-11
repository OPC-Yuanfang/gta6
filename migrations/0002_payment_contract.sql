-- Gta6 migration 0002: the payment contract's order ledger and tier table
-- (backend-contract.md resources: orders, plans). The entitlement read stays
-- subscription_state from migration 0001; orders is the idempotent ledger the
-- webhook upserts once per provider order, plans is the deterministic tier
-- read QA compares with the pricing contract.
--
--   npx wrangler d1 migrations apply DB --env preview --remote
--   npx wrangler d1 migrations apply DB --env production --remote

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  google_sub TEXT,
  buyer_email TEXT,
  tier TEXT,
  status TEXT,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders (buyer_email);

CREATE TABLE IF NOT EXISTS plans (
  tier TEXT PRIMARY KEY,
  price_usd REAL,
  limits_json TEXT
);

-- The two tiers exactly as the pricing contract (monetization/1.3) states
-- them: free runs the whole core on device, Insider is $9.99 billed once a
-- year with up to ten sync devices and zero ads.
INSERT OR REPLACE INTO plans (tier, price_usd, limits_json) VALUES
  ('free', 0, '{"usage_per_month":1000000,"tracked_items":1000000,"sync_devices":1,"ads":true}'),
  ('insider', 9.99, '{"sync_devices":10,"ads":0,"tracked_items":1000000}');
