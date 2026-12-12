// The site's own conversion-step recorder for "used the tool".
//
// Fires once per browser session, on the visitor's first real tool action —
// a tick or a tracked add. Every tool on the site (map, checklists, mission
// ledger, tracker) writes the one shared progress store (lib/progress-file.ts),
// so that store is the single place this gets called from.
//
// The event goes straight into the site's own event log (POST /api/_site/events,
// stored in D1 shipsite_events) so the funnel step is counted even when an
// ad-blocker removes Plausible, and is also forwarded to Plausible when its
// script is up.

const SESSION_KEY = "gta6-tool-used-session";

export function markToolUsed(action?: string) {
  if (typeof window === "undefined") return;
  try {
    if (window.sessionStorage.getItem(SESSION_KEY)) return;
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // private mode: dedupe is best-effort; still record this use
  }
  const props = action ? { action } : {};
  const body = JSON.stringify({ name: "tool_used", path: window.location.pathname, props });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/_site/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch {
    // analytics storage is fire-and-forget; never disturb the visitor's action
  }
  try {
    const plausible = (window as unknown as { plausible?: (name: string, opts?: { props?: Record<string, unknown> }) => void }).plausible;
    plausible?.("tool_used", { props });
  } catch {
    // Plausible is optional
  }
}
