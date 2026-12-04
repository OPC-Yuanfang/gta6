#!/usr/bin/env node
// The site's own real-path check. Every page the build exports must serve on
// the deployed copy, and every internal page link it carries must land on a
// route the site configures (lib/site-config.json) that also serves. This is
// the guard the /missions/ CTA needed: it pointed at a page no route registry
// knew about, and the gap slipped through several QA rounds (2026-12) because
// nothing pre-ship compared rendered links against the route registry.
//
//   node checks/verify-live.mjs [base-url]
//
// base-url is the deployed copy to read; without one the check runs against
// dist/ on disk (registry + build structure only).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const siteRoot = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const distDir = path.join(siteRoot, 'dist');
const baseArg = process.argv[2] || '';
const base = baseArg ? baseArg.replace(/\/+$/, '') : '';

function normalize(href) {
  const raw = String(href).split(/[?#]/, 1)[0] || '/';
  const withLeading = raw.startsWith('/') ? raw : `/${raw}`;
  const stripped = withLeading.replace(/\/+$/, '');
  return stripped ? `${stripped}/` : '/';
}

const config = JSON.parse(fs.readFileSync(path.join(siteRoot, 'lib', 'site-config.json'), 'utf8'));
const configured = new Set(
  (config.routes ?? [])
    .filter((route) => typeof route?.path === 'string' && Boolean(route.path))
    .map((route) => normalize(route.path)),
);

function exportedRoutes() {
  const routes = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html') {
        const rel = path.relative(distDir, full).split(path.sep).join('/');
        routes.push(rel === 'index.html' ? '/' : `/${rel.slice(0, -'index.html'.length)}`);
      }
    }
  };
  walk(distDir);
  return routes;
}

function looksLikePage(href) {
  const last = normalize(href).replace(/\/+$/, '').split('/').pop() ?? '';
  return last === '' || !/\.[a-z0-9]{1,8}$/i.test(last);
}

const routes = fs.existsSync(distDir) ? exportedRoutes() : [];
const failures = [];
const fetched = new Map();

async function fetchPage(url) {
  if (fetched.has(url)) return fetched.get(url);
  const started = Date.now();
  let result;
  try {
    const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { Accept: 'text/html' } });
    const body = response.status >= 200 && response.status < 500 ? await response.text() : '';
    result = { status: response.status, ms: Date.now() - started, ok: response.status >= 200 && response.status < 400, body };
  } catch (error) {
    result = { status: 0, ms: Date.now() - started, ok: false, body: '', error: String((error && error.message) || error) };
  }
  fetched.set(url, result);
  return result;
}

function internalHrefs(html) {
  const out = new Set();
  for (const match of String(html).matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)) {
    const href = match[1];
    if (href.startsWith('/')) out.add(href);
  }
  return [...out];
}

function hrefTarget(href) {
  if (looksLikePage(href)) return normalize(href);
  return href.split(/[?#]/, 1)[0] || '/';
}

let pages = 0;
let hrefCount = 0;
let slowest = 0;

if (!base) {
  for (const route of routes) {
    pages += 1;
    const file = path.join(distDir, route === '/' ? 'index.html' : `${route.slice(1)}index.html`);
    const html = fs.readFileSync(file, 'utf8');
    for (const href of internalHrefs(html)) {
      hrefCount += 1;
      if (looksLikePage(href) && !configured.has(normalize(href))) {
        failures.push(`${route}: internal link ${href} is not a configured route`);
        continue;
      }
      const target = hrefTarget(href);
      const targetPath = looksLikePage(href)
        ? path.join(distDir, target === '/' ? 'index.html' : `${target.slice(1)}index.html`)
        : path.join(distDir, target.slice(1));
      if (!fs.existsSync(targetPath)) failures.push(`${route}: internal link ${href} is not built into dist/`);
    }
  }
  console.log(`verify-live (dist): ${pages} pages, ${hrefCount} internal links, ${failures.length} failures`);
} else {
  for (const route of routes) {
    const page = await fetchPage(new URL(route, `${base}/`).toString());
    slowest = Math.max(slowest, page.ms);
    pages += 1;
    if (!page.ok) {
      failures.push(`${route}: served ${page.status || 'no response'} in ${page.ms}ms${page.error ? ` (${page.error})` : ''}`);
      continue;
    }
    if (page.ms > 15000) failures.push(`${route}: took ${page.ms}ms, over the 15s load budget`);
    for (const href of internalHrefs(page.body)) {
      hrefCount += 1;
      if (looksLikePage(href) && !configured.has(normalize(href))) {
        failures.push(`${route}: internal link ${href} is not a configured route`);
        continue;
      }
      const res = await fetchPage(new URL(hrefTarget(href), `${base}/`).toString());
      slowest = Math.max(slowest, res.ms);
      if (!res.ok) failures.push(`${route}: link ${href} served ${res.status || 'no response'} in ${res.ms}ms${res.error ? ` (${res.error})` : ''}`);
    }
  }
  console.log(`verify-live (${base}): ${pages} pages, ${hrefCount} internal links, slowest fetch ${slowest}ms, ${failures.length} failures`);
}

for (const line of failures) console.log(`FAIL ${line}`);
if (failures.length) {
  console.log('VERIFY-LIVE FAILED');
  process.exit(1);
}
console.log('VERIFY-LIVE PASSED');
