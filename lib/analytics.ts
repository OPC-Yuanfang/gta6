// Custom growth events the site's own tools fire ("tool:first-tick",
// "tool:export", "tool:marker-open"), wired to the analytics integration the
// site is configured with: Plausible, loaded by
// components/site/AnalyticsTags.tsx from lib/site-config.json's
// analyticsTags.plausible (production builds only — the preview never
// carries analytics, so the vendor call below is a no-op there).
//
// Every event is also recorded in-window under window.__shipsiteEvents so
// the funnel is readable on any build, the way lib/shipsite-events.ts
// records its own steps. Analytics must never break the tool: every call is
// guarded.

type EventProps = Record<string, string | number | boolean>;

type PlausibleFn = (name: string, options?: { props?: Record<string, unknown> }) => void;

export function trackEvent(name: string, props: EventProps = {}) {
  if (typeof window === "undefined") return;
  const w = window as typeof window & {
    plausible?: PlausibleFn;
    __shipsiteEvents?: Array<{ step: string; at: number; props?: EventProps }>;
  };
  try {
    (w.__shipsiteEvents ??= []).push({ step: name, at: Date.now(), props });
  } catch {
    // a frozen record must never break the tool
  }
  try {
    w.plausible?.(name, { props });
  } catch {
    // analytics must never break the tool
  }
}
