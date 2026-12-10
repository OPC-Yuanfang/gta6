"use client";

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

// The site's analytics loader: every analytics tag lib/site-config.json holds
// under analyticsTags — GA4, Clarity, Google Tag Manager, Cloudflare Web
// Analytics and Plausible — each loaded only when its key is there, on a
// production build only (previews stay untracked, per the plan). Shipsite
// keeps analyticsTags current from the owner's settings, so an id change
// needs no code change here: no id is written into this component and none is
// read from the environment at build time — every id comes from the config.

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

const TAG_MARKER = "data-shipsite-analytics-tag";

export default function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    // Guard against a double effect run appending each tag twice.
    if (document.head.querySelector(`script[${TAG_MARKER}]`)) return;

    const append = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
      script.setAttribute(TAG_MARKER, "true");
      document.head.appendChild(script);
    };

    if (tags.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() {
        window.dataLayer!.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", tags.ga4);
      append(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }
    if (tags.clarity) {
      window.clarity =
        window.clarity ||
        function clarity() {
          (window.clarity!.q = window.clarity!.q || []).push(arguments);
        };
      append(`https://www.clarity.ms/tag/${tags.clarity}`);
    }
    if (tags.gtm) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      append(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }
    if (tags.cloudflare) {
      append("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
    if (tags.plausible?.src && tags.plausible?.domain) {
      append(tags.plausible.src, { "data-domain": tags.plausible.domain });
    }
  }, []);
  return null;
}
