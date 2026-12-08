"use client";

import { useEffect } from "react";

// The site's analytics loader. Plausible aggregates page views without cookies;
// it loads only on a production build (previews stay untracked, per the plan).
// The ids come in as props from lib/site-config.json analyticsTags — never
// written into a component, never read from the environment.

export default function Analytics({ src, domain }: { src?: string; domain?: string }) {
  const production = process.env.NEXT_PUBLIC_BUILD_ENV === "production";
  useEffect(() => {
    if (!production || !src || !domain) return;
    const script = document.createElement("script");
    script.defer = true;
    script.dataset.domain = domain;
    script.dataset.api = src.replace(/\/js\/script\.js$/, "").replace(/^https:\/\//, "");
    script.src = src;
    document.head.appendChild(script);
  }, [production, src, domain]);
  return null;
}
