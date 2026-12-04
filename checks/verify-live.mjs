#!/usr/bin/env node
// checks/verify-live.mjs — the site's real-path check, run before ship.
//
// Crawls every built page in dist/ and fails when any internal href points to
// a route that lib/site-config.json (the site's route registry) does not
// configure, or to a file the build did not emit. Also checks that every
// configured route actually serves, and that sitemap.xml lists only
// configured routes — the route-check class of regression, caught here.
//
// Usage: node checks/verify-live.mjs   (after npm run build)
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
if (!existsSync(dist)) {
  console.error("VERIFY_LIVE FAIL: dist/ not found — run npm run build first");
  process.exit(1);
}

const cfg = JSON.parse(readFileSync(join(root, "lib", "site-config.json"), "utf8"));
const routes = (cfg.routes ?? []).map((r) => r.path);
if (!routes.length) {
  console.error("VERIFY_LIVE FAIL: lib/site-config.json routes[] is empty");
  process.exit(1);
}

function routeMatches(pattern, pathname) {
  if (pattern === pathname) return true;
  if (pattern.includes("{slug}")) {
    return new RegExp("^" + pattern.replace("{slug}", "[^/]+") + "$").test(pathname);
  }
  return false;
}

function isConfigured(pathname) {
  return routes.some((p) => routeMatches(p, pathname));
}

// Static export: /missions/ -> dist/missions/index.html (also accept .html).
function servesFromDist(pathname) {
  const bare = pathname.replace(/\/+$/, "").replace(/^\//, "");
  const candidates =
    bare === "" ? ["index.html"] : [`${bare}/index.html`, `${bare}.html`];
  return candidates.some((c) => existsSync(join(dist, c)));
}

function distPages() {
  const out = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith(".html")) out.push(p);
    }
  };
  walk(dist);
  return out;
}

const ASSET_PREFIXES = ["/_next/", "/images/", "/brand/", "/runtime/"];
function isPageHref(href) {
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  if (ASSET_PREFIXES.some((pre) => href.startsWith(pre))) return false;
  const last = href.split("/").pop() ?? "";
  return !last.includes("."); // .svg/.png/.xml/… are assets, not page routes
}

const pages = distPages();
const failures = [];
let hrefsChecked = 0;

for (const file of pages) {
  const html = readFileSync(file, "utf8");
  const page =
    "/" + file.slice(dist.length + 1).replace(/(^index\.html$|\/index\.html$)/, "");
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    let href = m[1];
    if (/^(mailto:|tel:|https?:|\/\/|#)/.test(href)) continue;
    href = href.split("#")[0].split("?")[0];
    if (!href || !isPageHref(href)) continue;
    hrefsChecked += 1;
    if (!isConfigured(href)) {
      failures.push(`unconfigured route: ${href} (linked from ${page})`);
    } else if (!servesFromDist(href)) {
      failures.push(`configured but not emitted: ${href} (linked from ${page})`);
    }
  }
}

for (const route of routes) {
  if (route.includes("{slug}")) {
    const any = pages.some((f) =>
      routeMatches(route, "/" + f.slice(dist.length + 1).replace(/index\.html$/, "")),
    );
    if (!any) failures.push(`configured route serves no page: ${route}`);
    continue;
  }
  if (!servesFromDist(route)) failures.push(`configured route serves no page: ${route}`);
}

const sitemapPath = join(dist, "sitemap.xml");
if (existsSync(sitemapPath)) {
  const xml = readFileSync(sitemapPath, "utf8");
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    let pathname;
    try {
      pathname = new URL(m[1]).pathname;
    } catch {
      pathname = m[1];
    }
    if (!isConfigured(pathname)) {
      failures.push(`sitemap lists unconfigured route: ${pathname}`);
    }
  }
}

if (failures.length) {
  console.error(`VERIFY_LIVE FAIL: ${failures.length} problem(s)`);
  for (const f of failures) console.error("  - " + f);
  process.exit(1);
}
console.log(
  `VERIFY_LIVE PASS: ${pages.length} pages crawled, ${hrefsChecked} internal page hrefs checked, all ${routes.length} configured routes serve`,
);
