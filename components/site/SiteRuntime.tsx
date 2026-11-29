"use client";

import { useEffect } from "react";
import { trackPageView, wireCheckoutTracking } from "@/lib/analytics";

// The site's own data layer, rendered by SiteFooter on every page. It fires
// page_view and wires the checkout links' tracking for the site's event log
// (/api/_site/events — kept in the site's own D1 database), and, on the
// production site only, appends each analytics tag the owner connected in
// lib/site-config.json analyticsTags (each key only when that platform is
// present). It renders nothing.

const PRODUCTION = process.env.NEXT_PUBLIC_BUILD_ENV === "production";

type AnalyticsTags = Record<string, string>;

function appendScript(src: string, attrs: Record<string, string> = {}, added: HTMLScriptElement[]) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
  document.head.appendChild(script);
  added.push(script);
}

export default function SiteRuntime({ analyticsTags }: { analyticsTags?: AnalyticsTags }) {
  useEffect(() => {
    trackPageView();
    return wireCheckoutTracking();
  }, []);

  useEffect(() => {
    if (!PRODUCTION || !analyticsTags) return;
    const added: HTMLScriptElement[] = [];
    // GA4: define gtag before the loader script is appended, the way its
    // own snippet does.
    const ga4 = analyticsTags.ga4 ?? analyticsTags.ga;
    if (ga4) {
      const w = window as Window & { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer ?? [];
      if (typeof w.gtag !== "function") {
        w.gtag = function gtag(...args: unknown[]) {
          w.dataLayer?.push(args);
        };
      }
      w.gtag("js", new Date());
      w.gtag("config", ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`, {}, added);
    }
    // Plausible: the domain is the tag value. The plain script.js is the
    // sanctioned loader; custom events go through window.plausible manually.
    if (analyticsTags.plausible) {
      appendScript("https://plausible.io/js/script.js", { "data-domain": analyticsTags.plausible }, added);
    }
    // Clarity: a function with a q queue, then the loader, as its snippet does.
    const clarityId = analyticsTags.clarity;
    if (clarityId) {
      const w = window as Window;
      if (typeof w.clarity !== "function") {
        const clarityFn: ((...args: unknown[]) => void) & { q?: unknown[] } = function clarity(...args: unknown[]) {
          clarityFn.q?.push(args);
        };
        clarityFn.q = [];
        w.clarity = clarityFn;
      }
      appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`, {}, added);
    }
    // The Cloudflare beacon carries its token in a data attribute.
    const beaconToken = analyticsTags.cloudflareBeacon ?? analyticsTags.cfBeacon;
    if (beaconToken) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", { "data-cf-beacon": JSON.stringify({ token: beaconToken }) }, added);
    }
    return () => {
      for (const script of added) script.remove();
    };
  }, [analyticsTags]);

  return null;
}
