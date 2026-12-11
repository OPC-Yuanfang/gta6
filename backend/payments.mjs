// Gta6's payment channel: Waffo, the pricing contract's only provider. The
// contract states what sells — one paid tier, Insider, $9.99 billed once a
// year — and this module is the whole channel: hosted checkout, return,
// webhook, the plan read, the billing portal and the status probe.
//
// Mode follows the Worker's environment, never which keys happen to be
// present: preview charges with the PAYMENT_TEST_* keys in Waffo's test
// mode, production charges live with PAYMENT_*. The Insider subscription
// product is created once (tagged shipsite_project_id / shipsite_tier_id)
// and its id is pinned as WAFFO_INSIDER_PRODUCT_ID in wrangler.toml — Waffo
// prices live on the product, so there is no separate price id. Checkout is
// guest checkout: no account needed, Waffo collects the buyer's email on
// its hosted page, and /api/pay/return grants the plan to that email and
// leaves a gta6_buyer cookie so this browser reads the plan back.
//
// The handlers take an optional helpers object so the router can hand over
// api.mjs's own json/noticePage/session helpers; every helper has a local
// fallback, so the module also runs standalone (tests, wrangler dev).

import { WaffoPancake } from "@waffo/pancake-ts";

// The plans contract, verbatim from the pricing contract's tiers (the same
// numbers migration 0002 seeds into the D1 `plans` table).
export const PLANS = [
  {
    id: "free",
    name: "Free",
    billing_period: "none",
    price_usd: 0,
    checkout: "disabled",
    limits: { usage_per_month: 1000000, tracked_items: 1000000, sync_devices: 1, ads: true },
    entitlements: [
      "The full interactive Leonida map with all five marker types",
      "Every collectible checklist and the mission ledger",
      "Progress saved in your own browser, export and import as JSON",
      "A few small ad slots outside the tool area",
    ],
  },
  {
    id: "insider",
    name: "Insider",
    billing_period: "year",
    price_usd: 9.99,
    checkout: "enabled",
    limits: { sync_devices: 10, ads: 0, tracked_items: 1000000 },
    entitlements: [
      "Everything in Free, with zero ads",
      "Progress synced across up to 10 devices",
      "Track up to 1,000,000 items",
    ],
  },
];

// ---------- local helpers (fallbacks when the router passes no helpers) ----------

const nowIso = () => new Date().toISOString();

function localJson(data, status = 200, extraHeaders = {}) {
  return new Response(`${JSON.stringify(data, null, 2)}\n`, {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extraHeaders },
  });
}

function getCookie(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function localNoticePage(title, message, status, links = [["Back to the map", "/"]]) {
  const linkHtml = links.map(([label, href]) => `<a href="${esc(href)}">${esc(label)}</a>`).join(" ");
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

async function readSessionLocal(env, request) {
  const sid = getCookie(request, "shipsite_session") ?? getCookie(request, "gta6_session");
  if (!sid || !env.DB) return null;
  const row = await env.DB.prepare("SELECT session_id, user_id, google_sub, email, expires_at, device_label FROM auth_sessions WHERE session_id = ?").bind(sid).first();
  if (!row) return null;
  if (row.expires_at && row.expires_at <= nowIso()) return null;
  return row;
}

async function setSubscriptionStateLocal(db, userId, plan, status, renewalAt) {
  await db
    .prepare("INSERT INTO subscription_state (user_id, plan, status, renewal_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET plan = excluded.plan, status = excluded.status, renewal_at = excluded.renewal_at")
    .bind(userId, plan, status, renewalAt)
    .run();
}

// ---------- waffo client ----------

function paymentKeys(env) {
  const test = String(env.SHIPSITE_ENVIRONMENT ?? "preview") !== "production";
  const merchantId = String((test ? env.PAYMENT_TEST_MERCHANT_ID : env.PAYMENT_MERCHANT_ID) ?? "").trim();
  const privateKey = String((test ? env.PAYMENT_TEST_PRIVATE_KEY : env.PAYMENT_PRIVATE_KEY) ?? "").trim();
  const storeId = String(env.WAFFO_STORE_ID ?? "").trim();
  return { test, merchantId, privateKey, storeId, environment: test ? "test" : "prod" };
}

function tierIds(env, tier) {
  const key = String(tier).toUpperCase();
  return {
    productId: String(env[`WAFFO_${key}_PRODUCT_ID`] ?? "").trim(),
  };
}

function waffo(env) {
  const keys = paymentKeys(env);
  if (!keys.merchantId || !keys.privateKey) return { keys, client: null };
  try {
    const client = new WaffoPancake({ merchantId: keys.merchantId, privateKey: keys.privateKey, environment: keys.environment });
    return { keys, client };
  } catch {
    return { keys, client: null };
  }
}

function connected(env) {
  const { keys, client } = waffo(env);
  const { productId } = tierIds(env, "insider");
  return Boolean(client && keys.storeId && productId);
}

async function createCheckoutSession(client, params) {
  const guest = client.checkout?.anonymous ?? client.checkout;
  if (typeof guest?.create === "function") return guest.create(params);
  if (typeof client.checkout?.create === "function") return client.checkout.create(params);
  throw new Error("the Waffo SDK exposes no checkout creation method");
}

async function fetchCheckoutSession(client, sid) {
  const hosts = [client.checkout?.sessions, client.checkoutSessions, client.checkout];
  for (const host of hosts) {
    for (const name of ["get", "retrieve", "read"]) {
      if (typeof host?.[name] === "function") {
        try {
          const detail = await host[name](sid);
          if (detail) return detail;
        } catch {}
      }
    }
  }
  return null;
}

async function createPortalLink(client, params) {
  const hosts = [client.customers, client.customer, client.customerPortal, client.portal];
  for (const host of hosts) {
    for (const name of ["createPortalLink", "createCustomerPortalLink", "portalLink", "createPortalSession"]) {
      if (typeof host?.[name] === "function") {
        try {
          const link = await host[name](params);
          if (link) return link;
        } catch {}
      }
    }
  }
  return null;
}

const pickUrl = (o) => o?.checkoutUrl ?? o?.url ?? o?.checkout_url ?? o?.portalUrl ?? null;
const paidStatuses = ["completed", "complete", "paid", "succeeded", "success", "confirmed", "active"];
const metaOf = (d) => d?.orderMetadata ?? d?.checkoutSession?.metadata ?? d?.metadata ?? {};
const cookieOf = (request, name) => {
  const header = request?.headers?.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const at = part.indexOf("=");
    if (at > -1 && part.slice(0, at).trim() === name) return decodeURIComponent(part.slice(at + 1).trim());
  }
  return "";
};

// The account a plan belongs to: a signed-in buyer's own account row, else
// a deterministic guest row for the buyer's email (guest checkout, no
// account). The email's row keeps working if they later sign in.
async function userForEmail(db, email) {
  const address = String(email ?? "").trim().toLowerCase();
  if (!address || !db) return null;
  const row = await db.prepare("SELECT user_id, google_sub, email FROM auth_sessions WHERE email = ? ORDER BY created_at DESC LIMIT 1").bind(address).first();
  if (row) return row;
  return { user_id: `guest:${address}`, google_sub: null, email: address };
}

export async function handlePayStatus(request, env, url, H = {}) {
  const j = H.json ?? localJson;
  const { keys, client } = waffo(env);
  const products = {};
  for (const plan of PLANS) {
    if (plan.checkout !== "enabled") continue;
    const { productId } = tierIds(env, plan.id);
    if (productId) products[plan.id] = { productId };
  }
  return j({
    provider: "waffo",
    keysBound: Boolean(client && keys.storeId),
    mode: keys.test ? "test" : "live",
    project: String(env.SHIPSITE_PROJECT_ID ?? ""),
    products,
  });
}

export async function handlePayPlan(request, env, url, H = {}) {
  const j = H.json ?? localJson;
  const { keys, client } = waffo(env);
  const db = (H.requireDb ?? (() => env.DB ?? null))(env);
  const read = H.readSession ?? readSessionLocal;
  const session = db ? await read(env, request).catch(() => null) : null;
  // Whose plan this browser sees: the signed-in account, else the buyer
  // cookie the return page left after a guest checkout.
  let who = session?.user_id ?? null;
  if (!who && db) {
    const buyer = cookieOf(request, "gta6_buyer");
    if (buyer) {
      const guest = await userForEmail(db, buyer).catch(() => null);
      who = guest?.user_id ?? null;
    }
  }
  let tier = "free";
  if (db && who) {
    const row = await db.prepare("SELECT plan, status FROM subscription_state WHERE user_id = ?").bind(who).first().catch(() => null);
    if (row && row.status === "active" && row.plan) tier = String(row.plan);
  }
  const plans = PLANS.map((p) => ({
    id: p.id,
    name: p.name,
    billing_period: p.billing_period,
    price_usd: p.price_usd,
    checkout: p.checkout,
    limits: p.limits,
    entitlements: p.entitlements,
  }));
  const plan = plans.find((p) => p.id === tier) ?? plans[0];
  const orderEcho = url?.searchParams?.get("order") ?? url?.searchParams?.get("session_id") ?? "";
  return j({
    provider: "waffo",
    test_mode: keys.test,
    connected: Boolean(client && keys.storeId),
    plans,
    tier,
    limits: plan.limits,
    visitor: { plan: tier, limits: plan.limits },
    offers: [],
    order: orderEcho ? { session_id: orderEcho } : null,
  });
}

export async function handlePayCheckout(request, env, url, H = {}) {
  const j = H.json ?? localJson;
  const notice = H.noticePage ?? localNoticePage;
  const html = H.wantsHtml ?? ((req) => (req.headers.get("Accept") ?? "").includes("text/html"));
  const planId = url.searchParams.get("plan") ?? "";
  const plan = PLANS.find((p) => p.id === planId && p.checkout === "enabled");
  if (!plan) return new Response(null, { status: 302, headers: { Location: `${url.origin}/pricing/` } });
  if (!connected(env)) {
    const message =
      "Checkout is not connected yet. The site owner saves the payment platform's keys and product ids, and then this button starts the Insider subscription on the provider's own checkout page. The map and checklists need no account meanwhile.";
    return html(request)
      ? notice("Checkout is not connected yet", message, 503, [["Back to the map", "/"], ["Pricing", "/pricing/"]])
      : j({ error: "payment_not_connected" }, 503);
  }
  // Guest checkout: no account needed. A signed-in visitor's email prefills
  // the cashier (still editable); everyone else types it on Waffo's page.
  const db = (H.requireDb ?? (() => env.DB ?? null))(env);
  const read = H.readSession ?? readSessionLocal;
  const session = db ? await read(env, request).catch(() => null) : null;
  const { keys, client } = waffo(env);
  const { productId } = tierIds(env, plan.id);
  const rawReturn = url.searchParams.get("return") ?? "";
  const landing = rawReturn.startsWith("/") && !rawReturn.startsWith("//") ? rawReturn.slice(0, 300) : "/";
  try {
    const created = await createCheckoutSession(client, {
      productId,
      currency: "USD",
      ...(session?.email ? { buyerEmail: session.email } : {}),
      successUrl: `${url.origin}/api/pay/return`,
      metadata: {
        shipsite_project_id: String(env.SHIPSITE_PROJECT_ID ?? ""),
        shipsite_tier_id: plan.id,
        ...(session?.user_id ? { shipsite_user_id: session.user_id } : {}),
        shipsite_landing: landing,
      },
    });
    const target = pickUrl(created);
    if (!target) throw new Error("checkout session carried no url");
    return new Response(null, { status: 303, headers: { Location: target } });
  } catch {
    const message = "Checkout could not start. Nothing was charged — try again from the pricing page in a minute.";
    return html(request)
      ? notice("Checkout could not start", message, 502, [["Back to pricing", "/pricing/"]])
      : j({ error: "checkout_failed" }, 502);
  }
}

export async function handlePayReturn(request, env, url, H = {}) {
  const notice = H.noticePage ?? localNoticePage;
  const now = H.nowIso ?? nowIso;
  const { keys, client } = waffo(env);
  const sid = ["session_id", "checkout_session_id", "sessionId", "waffo_session", "session"]
    .map((n) => url.searchParams.get(n))
    .find(Boolean) ?? "";
  const db = (H.requireDb ?? (() => env.DB ?? null))(env);
  if (!client || !sid || !db) {
    return notice(
      "Checkout did not finish",
      "The payment provider did not confirm this checkout, so nothing was granted. Nothing was charged twice either — start again from the pricing page when you like.",
      400,
      [["Back to pricing", "/pricing/"], ["Back to the map", "/"]],
    );
  }
  const detail = await fetchCheckoutSession(client, sid).catch(() => null);
  const status = String(detail?.status ?? detail?.paymentStatus ?? detail?.payment_status ?? "").toLowerCase();
  if (!detail || !paidStatuses.includes(status)) {
    return notice(
      "The payment is not confirmed yet",
      "The provider has not marked this checkout as paid. If you completed the payment, the plan is applied automatically within a minute — reload the map after that.",
      202,
      [["Back to the map", "/"], ["Pricing", "/pricing/"]],
    );
  }
  const meta = metaOf(detail);
  // Guest checkout: the buyer's email on the cashier is the identity. Keep a
  // buyer cookie so this browser reads its plan back without an account.
  const buyerEmail = String(detail?.buyerEmail ?? detail?.buyer_email ?? meta?.shipsite_buyer_email ?? "").trim().toLowerCase();
  const session = await userForEmail(db, buyerEmail).catch(() => null);
  if (!session || !session.email) {
    return notice(
      "The checkout carried no email",
      "The payment went through, but the provider did not tell us which email bought it, so the plan is not switched on yet. Write to us with your order confirmation and we will sort it by hand.",
      400,
      [["Contact us", "/contact/"], ["Back to the map", "/"]],
    );
  }
  const tier = String(meta?.shipsite_tier_id ?? "insider");
  const amountUsd = Number(detail?.amount ?? detail?.totalAmount ?? detail?.amountUsd ?? NaN);
  const orderId = String(detail?.orderId ?? detail?.order_id ?? `sess_${sid}`).slice(0, 100);
  const renewalAt = String(detail?.currentPeriodEnd ?? detail?.current_period_end ?? new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString());
  await db
    .prepare("INSERT INTO orders (id, google_sub, buyer_email, tier, status, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status")
    .bind(orderId, session.google_sub ?? null, session.email ?? "", tier, "paid", now())
    .run();
  await (H.setSubscriptionState ?? setSubscriptionStateLocal)(db, session.user_id, tier, "active", renewalAt);
  (H.recordStoreEvent ?? (() => {}))(env, "purchase", { plan: tier, amount_usd: Number.isFinite(amountUsd) ? amountUsd : undefined, test: keys.test });
  const landing = String(meta?.shipsite_landing ?? "/");
  const target = landing.startsWith("/") && !landing.startsWith("//") ? landing : "/";
  const cookie = `gta6_buyer=${encodeURIComponent(buyerEmail)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;
  return new Response(null, { status: 303, headers: { Location: `${url.origin}${target}${target.includes("?") ? "&" : "?"}insider=welcome`, "Set-Cookie": cookie } });
}

export async function handlePayWebhook(request, env, url, H = {}) {
  const j = H.json ?? localJson;
  const now = H.nowIso ?? nowIso;
  const db = (H.requireDb ?? (() => env.DB ?? null))(env);
  if (!db) return j({ error: "storage_unavailable" }, 500);
  const raw = await request.text();
  const signature = ["waffo-signature", "x-waffo-signature", "signature"]
    .map((n) => request.headers.get(n))
    .find(Boolean) ?? "";
  const { keys, client } = waffo(env);
  let event = null;
  if (typeof client?.webhooks?.verify === "function") {
    try {
      event = client.webhooks.verify(raw, signature, { environment: keys.environment });
      if (event && typeof event.then === "function") event = await event;
    } catch {
      return j({ error: "invalid_signature" }, 401);
    }
  }
  if (!event?.eventType) return j({ error: "invalid_signature" }, 401);
  const type = String(event.eventType ?? "");
  const data = event.data ?? {};
  const meta = metaOf(data);
  const orderId = String(data?.orderId ?? data?.order_id ?? data?.id ?? event.id ?? "").slice(0, 100);
  const tier = String(meta?.shipsite_tier_id ?? "insider");
  const email = String(data?.buyerEmail ?? data?.buyer_email ?? meta?.shipsite_buyer_email ?? "");
  const record = H.recordStoreEvent ?? (() => {});
  const amountUsd = Number(data?.amount ?? data?.totalAmount ?? NaN);

  if (type === "refund.succeeded" || type === "refund.failed") {
    if (orderId) {
      await db.prepare("UPDATE orders SET status = ? WHERE id = ?").bind(type === "refund.succeeded" ? "refunded" : "refund_failed", orderId).run().catch(() => {});
    }
    if (type === "refund.succeeded") {
      const user = meta?.shipsite_user_id ? { user_id: String(meta.shipsite_user_id) } : await userForEmail(db, email).catch(() => null);
      if (user) await (H.setSubscriptionState ?? setSubscriptionStateLocal)(db, user.user_id, tier, "canceled", null);
      record(env, "refund", { plan: tier, amount_usd: Number.isFinite(amountUsd) ? amountUsd : undefined, test: keys.test });
    }
    return j({ received: true });
  }

  // Event names are the SDK's exact WebhookEventType values.
  const renewals = [
    "subscription.activated",
    "subscription.renewed",
    "subscription.recovered",
    "subscription.payment_succeeded",
    "order.completed",
    "checkout.completed",
  ];
  const ends = ["subscription.canceled", "subscription.canceling", "subscription.past_due"];

  if (renewals.includes(type)) {
    const user = meta?.shipsite_user_id ? { user_id: String(meta.shipsite_user_id) } : await userForEmail(db, email).catch(() => null);
    if (user) {
      const renewalAt = String(data?.currentPeriodEnd ?? data?.current_period_end ?? new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString());
      if (orderId) {
        await db
          .prepare("INSERT INTO orders (id, google_sub, buyer_email, tier, status, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status")
          .bind(orderId, user.google_sub ?? null, user.email ?? email, tier, "paid", now())
          .run();
      }
      await (H.setSubscriptionState ?? setSubscriptionStateLocal)(db, user.user_id, tier, "active", renewalAt);
      record(env, "purchase", { plan: tier, amount_usd: Number.isFinite(amountUsd) ? amountUsd : undefined, test: keys.test });
    }
    return j({ received: true });
  }

  if (ends.includes(type)) {
    const user = meta?.shipsite_user_id ? { user_id: String(meta.shipsite_user_id) } : await userForEmail(db, email).catch(() => null);
    if (user) {
      const status = type === "subscription.past_due" ? "past_due" : "canceled";
      await (H.setSubscriptionState ?? setSubscriptionStateLocal)(db, user.user_id, tier, status, type === "subscription.canceling" ? String(data?.currentPeriodEnd ?? "") : null);
    }
    return j({ received: true });
  }

  return j({ received: true, ignored: type });
}

export async function handlePayPortal(request, env, url, H = {}) {
  const j = H.json ?? localJson;
  const notice = H.noticePage ?? localNoticePage;
  const db = (H.requireDb ?? (() => env.DB ?? null))(env);
  const read = H.readSession ?? readSessionLocal;
  const session = db ? await read(env, request).catch(() => null) : null;
  if (!db) return j({ error: "storage_unavailable" }, 500);
  // The buyer: signed-in account, else the guest row behind the buyer cookie.
  let who = session?.user_id ?? null;
  let buyerIdentity = session?.user_id ?? null;
  if (!who) {
    const buyer = cookieOf(request, "gta6_buyer");
    if (buyer) {
      const guest = await userForEmail(db, buyer).catch(() => null);
      who = guest?.user_id ?? null;
      // Anonymous checkout carries no buyer identity; Waffo keys the customer
      // by the buyer email, so the portal lookup tries that.
      buyerIdentity = buyer;
    }
  }
  if (!who) {
    return notice(
      "No purchase on this browser",
      "This browser has no Insider purchase to manage. If you bought Insider on another device, manage the subscription from that one, or write to us and we will help.",
      401,
      [["Back to pricing", "/pricing/"], ["Contact", "/contact/"]],
    );
  }
  const row = await db.prepare("SELECT plan, status FROM subscription_state WHERE user_id = ? AND status = 'active'").bind(who).first().catch(() => null);
  if (!row) {
    return notice(
      "No purchase found",
      "There is no active Insider subscription on this account. Start one from the pricing page — checkout runs on the provider's own hosted page.",
      404,
      [["Back to pricing", "/pricing/"], ["Back to the map", "/"]],
    );
  }
  const { keys, client } = waffo(env);
  if (!client || !keys.storeId) {
    return notice(
      "Billing is not connected yet",
      "The billing portal is not connected yet. The site owner connects the payment platform's keys, and then this page hands you to the provider's own billing portal.",
      503,
      [["Back to pricing", "/pricing/"], ["Back to the map", "/"]],
    );
  }
  const link = await createPortalLink(client, { storeId: keys.storeId, buyerIdentity }).catch(() => null);
  const target = pickUrl(link);
  if (!target) {
    return notice(
      "The billing portal did not open",
      "The provider did not return a billing portal link. Try again in a minute, or write to us through the contact page and we will handle the change by hand.",
      502,
      [["Back to pricing", "/pricing/"], ["Contact", "/contact/"]],
    );
  }
  return new Response(null, { status: 303, headers: { Location: target } });
}
