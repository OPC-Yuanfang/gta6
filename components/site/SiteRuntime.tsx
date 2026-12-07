"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";
import { trackPageView, wireCheckoutTracking } from "@/lib/analytics";

// The site's own data layer, mounted once in app/layout.tsx so it runs on
// every page. It fires
// page_view and wires the checkout links' tracking for the site's event log
// (/api/_site/events — kept in the site's own D1 database), and, on the
// production site only, appends each analytics tag the owner connected in
// lib/site-config.json analyticsTags (each key only when that platform is
// present). It renders nothing. It reads siteConfig.analyticsTags itself —
// never via props — so a tag change in the owner's settings needs no code
// change anywhere.

const PRODUCTION = process.env.NEXT_PUBLIC_BUILD_ENV === "production";

// One tag's value is either the plain identifier string it has always been
// (the GA4 measurement id, the Clarity project id, the beacon token, the
// Plausible domain) or an object carrying that identifier plus the loader's
// own address — the shape lib/site-config.json's validator requires of
// Plausible ({src, domain}). A string behaves exactly as before; an object
// falls back to the same sanctioned loader URL whenever it carries no src of
// its own.
type AnalyticsTag = string | { [key: string]: string | undefined };

type AnalyticsTags = Record<string, AnalyticsTag>;

function tagObject(tag: AnalyticsTag): { [key: string]: string | undefined } | null {
  return typeof tag === "object" && tag !== null ? tag : null;
}

/** The tag's loader address: the object's own src when it carries one, else
 * the plain form's sanctioned default. */
function tagSrc(tag: AnalyticsTag, fallback: string): string {
  const src = tagObject(tag)?.src;
  return typeof src === "string" && src ? src : fallback;
}

/** The tag's identifier: the string itself, or the object's field under the
 * platform's own name (domain / measurement id / project id / token). */
function tagId(tag: AnalyticsTag, keys: string[]): string | undefined {
  if (typeof tag === "string") return tag || undefined;
  for (const key of keys) {
    const value = tag[key];
    if (typeof value === "string" && value) return value;
  }
  return undefined;
}

function appendScript(src: string, attrs: Record<string, string> = {}, added: HTMLScriptElement[]) {
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
  document.head.appendChild(script);
  added.push(script);
}

export default function SiteRuntime() {
  useEffect(() => {
    trackPageView();
    return wireCheckoutTracking();
  }, []);

  useEffect(() => {
    const analyticsTags = siteConfig.analyticsTags;
    if (!PRODUCTION || !analyticsTags) return;
    const added: HTMLScriptElement[] = [];
    // GA4: define gtag before the loader script is appended, the way its
    // own snippet does. The measurement id serves both the loader URL's
    // query and the config call; an object may point the loader at its own
    // src instead of the gtag/js URL.
    const ga4Tag = analyticsTags.ga4 ?? analyticsTags.ga;
    const ga4 = ga4Tag ? tagId(ga4Tag, ["id", "measurementId"]) : undefined;
    if (ga4 && ga4Tag) {
      const w = window as Window & { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer ?? [];
      if (typeof w.gtag !== "function") {
        // The vendor's own bootstrap shape: each call pushes its arguments
        // object onto dataLayer, not an array.
        w.gtag = function gtag() {
          (w.dataLayer as unknown[]).push(arguments);
        };
      }
      w.gtag("js", new Date());
      w.gtag("config", ga4);
      appendScript(tagSrc(ga4Tag, `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`), {}, added);
    }
    // Plausible: the domain is the tag value ({src, domain} object or the
    // plain domain string). The plain script.js is the sanctioned loader;
    // custom events go through window.plausible manually.
    const plausibleTag = analyticsTags.plausible;
    const plausibleDomain = plausibleTag ? tagId(plausibleTag, ["domain"]) : undefined;
    if (plausibleTag && plausibleDomain) {
      appendScript(tagSrc(plausibleTag, "https://plausible.io/js/script.js"), { "data-domain": plausibleDomain }, added);
    }
    // Google Tag Manager: the dataLayer's gtm.start event, then its loader.
    const gtmTag = analyticsTags.gtm;
    const gtmId = gtmTag ? tagId(gtmTag, ["id"]) : undefined;
    if (gtmTag && gtmId) {
      const w = window as Window & { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer ?? [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(tagSrc(gtmTag, `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`), {}, added);
    }
    // Clarity: a function with a q queue, then the loader, as its snippet does.
    const clarityTag = analyticsTags.clarity;
    const clarityId = clarityTag ? tagId(clarityTag, ["id", "projectId"]) : undefined;
    if (clarityTag && clarityId) {
      const w = window as Window;
      if (typeof w.clarity !== "function") {
        const clarityFn: ((...args: unknown[]) => void) & { q?: unknown[] } = function clarity(...args: unknown[]) {
          clarityFn.q?.push(args);
        };
        clarityFn.q = [];
        w.clarity = clarityFn;
      }
      appendScript(tagSrc(clarityTag, `https://www.clarity.ms/tag/${encodeURIComponent(clarityId)}`), {}, added);
    }
    // The Cloudflare beacon carries its token in a data attribute. The
    // config key is the vendor's own name (analyticsTags.cloudflare); the
    // older aliases stay readable for a config that still carries one.
    const beaconTag = analyticsTags.cloudflare ?? analyticsTags.cloudflareBeacon ?? analyticsTags.cfBeacon;
    const beaconToken = beaconTag ? tagId(beaconTag, ["token"]) : undefined;
    if (beaconTag && beaconToken) {
      appendScript(tagSrc(beaconTag, "https://static.cloudflareinsights.com/beacon.min.js"), { "data-cf-beacon": JSON.stringify({ token: beaconToken }) }, added);
    }
    return () => {
      for (const script of added) script.remove();
    };
  }, []);

  return null;
}
