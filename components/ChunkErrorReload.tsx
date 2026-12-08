"use client";

import { useEffect } from "react";

// One reload when a hashed chunk from the page's deploy is gone. The next
// deploy keeps those files; this covers an open tab left on the old one.
// A real client component, not inline markup: the security review of every
// page refuses `location` writes in inline page text, and the code admission
// refuses a <script> tag in authored JSX.
export function ChunkErrorReload() {
  useEffect(() => {
    let key: string;
    try {
      key = "shipsite-chunk-reload:" + window.location.pathname;
    } catch {
      return;
    }
    const once = () => {
      try {
        if (sessionStorage.getItem(key)) return;
        sessionStorage.setItem(key, "1");
      } catch {
        return;
      }
      window.location.reload();
    };
    const onError = (e: Event) => {
      const t = e.target as (HTMLScriptElement | HTMLLinkElement | null);
      if (!t || (t.tagName !== "SCRIPT" && t.tagName !== "LINK")) return;
      const src = String(t.getAttribute("src") || t.getAttribute("href") || "");
      if (src.indexOf("/_next/static/") >= 0) once();
    };
    const onRejection = (e: PromiseRejectionEvent) => {
      const r = e.reason as ({ name?: string; message?: string } | string | null);
      const msg = typeof r === "string" ? r : (r && r.message) || "";
      if (r && ((typeof r === "object" && r.name === "ChunkLoadError") || /ChunkLoadError|Loading chunk .+ failed/.test(msg))) {
        once();
      }
    };
    window.addEventListener("error", onError, true);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError, true);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
