// The site's own analytics: every required event (page_view, task_start,
// task_complete, export, checkout) is queued on window.__shipsiteEvents and
// posted to the site's Worker at /api/_site/events, which keeps it in the
// site's D1 database. Analytics platforms (GA4, Plausible, Clarity, the
// Cloudflare beacon) are loaded by SiteRuntime on production pages only, from
// lib/site-config.json analyticsTags; when a platform's object is present its
// track call fires alongside the event log.

type EventProps = Record<string, string | number | boolean | null | undefined>;

declare global {
  interface Window {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    plausible?: (name: string, options?: { props?: EventProps }) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

const EVENT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;

function queue(name: string, path: string) {
  if (typeof window === "undefined") return;
  window.__shipsiteEvents = window.__shipsiteEvents ?? [];
  window.__shipsiteEvents.push({ name, path, at: new Date().toISOString() });
}

function send(name: string, props: EventProps) {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  queue(name, path);
  if (!EVENT_NAME_RE.test(name)) return;
  const w = window as Window;
  if (typeof w.gtag === "function") w.gtag("event", name, props);
  if (typeof w.plausible === "function") w.plausible(name, { props });
  if (typeof w.clarity === "function") {
    w.clarity("event", name);
    w.clarity("set", "funnel_step", name);
  }
  const body = JSON.stringify({ name, path, props });
  try {
    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {
    // sendBeacon refused (rare quota cases): fall through to fetch.
  }
  void fetch("/api/_site/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => undefined);
}

export function trackEvent(name: string, props: EventProps = {}) {
  send(name, props);
}

// A tool's first use fires task_start once per tool; the first finished core
// action (a ticked collectible, a restored import, a map result) fires
// task_complete once per tool as well. Task-order invariant: task_start never
// comes after task_complete for the same tool.
const taskStarted = new Set<string>();
const taskCompleted = new Set<string>();

export function toolEvent(tool: string, phase: "start" | "complete") {
  if (phase === "start") {
    if (taskStarted.has(tool)) return;
    taskStarted.add(tool);
    send("task_start", { tool });
    return;
  }
  if (taskCompleted.has(tool)) return;
  taskCompleted.add(tool);
  if (!taskStarted.has(tool)) {
    taskStarted.add(tool);
    send("task_start", { tool });
  }
  send("task_complete", { tool });
}

// task_error: a core action failed, through the same pipeline as the other
// events. reason is the site's own short code — never the error's text.
export function taskError(tool: string, reason: string) {
  send("task_error", { tool, reason });
}

// tool_job: one finished tool job (a scan, an import, a tick), reported at
// the visitor's first action afterwards — another run, a retry after a
// failure, an adjustment — or at pageleave, so the owner's numbers show how
// real jobs end. At most 4 numeric traits, and never anything the visitor
// typed.
type PendingJob = {
  tool: string;
  outcome: "success" | "error";
  reason?: string;
  ms: number;
  lane: string;
  traits: EventProps;
};

let pendingJob: PendingJob | null = null;
let pageleaveWired = false;

function wirePageleave() {
  if (typeof window === "undefined" || pageleaveWired) return;
  pageleaveWired = true;
  window.addEventListener("pagehide", () => {
    if (!pendingJob) return;
    const job = pendingJob;
    pendingJob = null;
    send("tool_job", { ...jobProps(job), next: "leave" });
  });
}

function jobProps(job: PendingJob): EventProps {
  return {
    tool: job.tool,
    outcome: job.outcome,
    ...(job.reason ? { reason: job.reason } : {}),
    ms: job.ms,
    lane: job.lane,
    ...job.traits,
  };
}

export function endToolJob(
  tool: string,
  outcome: "success" | "error",
  detail: { reason?: string; ms?: number; lane?: string; traits?: EventProps } = {},
) {
  pendingJob = {
    tool,
    outcome,
    ...(detail.reason ? { reason: detail.reason } : {}),
    ms: Math.max(0, Math.round(detail.ms ?? 0)),
    lane: detail.lane ?? "browser",
    traits: detail.traits ?? {},
  };
  wirePageleave();
}

export function flushToolJob(next?: "play" | "download" | "adjust" | "retry" | "another" | "leave") {
  if (!pendingJob) return;
  const job = pendingJob;
  pendingJob = null;
  send("tool_job", { ...jobProps(job), next: next ?? (job.outcome === "error" ? "retry" : "another") });
}

// page_view: entrance on this site's first view of the visit (the first view
// of this tab or a referrer from another host); returning when this browser
// opened the site on an earlier day, false on its first day; no returning
// prop when storage is unavailable. The landing path is remembered so the
// checkout event (and through it the payment webhook's purchase row) can say
// where this customer came from.
export function trackPageView() {
  if (typeof window === "undefined") return;
  let entrance = false;
  try {
    const seen = window.sessionStorage.getItem("sse_seen");
    const referrer = document.referrer ? new URL(document.referrer).hostname : "";
    const external = referrer !== "" && referrer !== window.location.hostname;
    if (!seen || external) {
      entrance = true;
      window.sessionStorage.setItem("sse_seen", "1");
      window.sessionStorage.setItem("sse_landing", `${window.location.pathname}${window.location.search}`);
    }
  } catch {
    // Storage unavailable: no entrance/landing props.
  }
  let returning: boolean | undefined;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const first = window.localStorage.getItem("sse_first_day");
    if (!first) {
      window.localStorage.setItem("sse_first_day", today);
      returning = false;
    } else if (first !== today) {
      returning = true;
    }
  } catch {
    // Storage unavailable: no returning prop.
  }
  send("page_view", returning === undefined ? { entrance } : { entrance, returning });
}

// The checkout link's click is the site's own record that this visitor moved
// from a plan to payment; the landing path rides along in the query so the
// checkout session (and its webhook purchase row) can carry it.
export function wireCheckoutTracking() {
  if (typeof document === "undefined") return () => undefined;
  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target.closest("[data-shipsite-checkout]") : null;
    if (!(target instanceof HTMLAnchorElement)) return;
    let landing: string | undefined;
    try {
      landing = window.sessionStorage.getItem("sse_landing") ?? undefined;
    } catch {
      landing = undefined;
    }
    trackEvent("checkout", { product: target.dataset.product ?? undefined, landing });
    if (landing) {
      try {
        const url = new URL(target.href);
        url.searchParams.set("landing", landing);
        target.href = url.toString();
      } catch {
        // Keep the href as it is.
      }
    }
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}
