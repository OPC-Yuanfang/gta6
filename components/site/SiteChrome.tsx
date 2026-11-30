"use client";

import { useState } from "react";

import type { SiteConfig } from "@/lib/site-config";
import { normalizeRoutePath } from "@/lib/site-config";
import { usePathname } from "next/navigation";
import SiteRuntime from "@/components/site/SiteRuntime";
import { uiStringsFor } from "@/lib/ui-strings";

// The site's shared chrome: header (skip link, brand, nav) and footer
// (groups from config + the fan-site smallprint). The header is a client
// component only so aria-current comes from usePathname and never depends
// on each page passing its path. Every word comes from config or
// lib/ui-strings. The site launches free first, so the chrome carries no
// sign-in or checkout control.

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className ?? "brand-mark"} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path
        d="M16 4.5c-4.8 0-8.7 3.7-8.7 8.3 0 6.1 8.7 14.7 8.7 14.7s8.7-8.6 8.7-14.7c0-4.6-3.9-8.3-8.7-8.3z"
        fill="#ff7a2e"
      />
      <path
        d="M12.1 13.6l2.8 2.8 5.2-5.2"
        fill="none"
        stroke="#1b1410"
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SiteHeader({
  config,
  path,
  currentPath,
}: {
  config: SiteConfig;
  path: string;
  currentPath?: string;
}) {
  const strings = uiStringsFor(config.language);
  const pathname = usePathname();
  const current = normalizeRoutePath(currentPath ?? pathname ?? path);
  const [navOpen, setNavOpen] = useState(false);
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">
        {strings.skipToContent}
      </a>
      <div className="container site-header-row">
        <a className="brand" href="/" aria-label={`${config.brandName} home`}>
          {config.brandLogo ? (
            <img className="brand-logo" src={config.brandLogo} alt="" />
          ) : (
            <BrandMark />
          )}
          <span className="brand-name">{config.brandName}</span>
        </a>
        {/* Phones: three nav links plus the brand no longer fit one header row,
            so the links fold behind this Menu toggle (drawer opens in place). */}
        <button
          type="button"
          className="nav-toggle"
          aria-expanded={navOpen}
          aria-controls="primary-nav"
          onClick={() => setNavOpen((open) => !open)}
        >
          <span aria-hidden="true" className="nav-toggle-mark">
            +
          </span>
          {strings.menuLabel}
        </button>
        <nav id="primary-nav" className={navOpen ? "site-nav is-open" : "site-nav"} aria-label="Primary">
          <ul>
            {(config.nav ?? []).map((link) => {
              const isCurrent = normalizeRoutePath(link.href) === current;
              return (
                <li key={link.href}>
                  <a href={link.href} aria-current={isCurrent ? "page" : undefined}>
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  const note = config.footerNote ?? null;
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a className="brand" href="/" aria-label={`${config.brandName} home`}>
            <BrandMark />
            <span className="brand-name">{config.brandName}</span>
          </a>
        </div>
        {groups.map((group) => (
          <nav key={group.title} className="footer-group" aria-label={group.title}>
            <h2 className="footer-h">{group.title}</h2>
            <ul className="footer-links">
              {group.links.map((link) => (
                <li key={link.href}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container footer-small">
        {note ? <p>{note}</p> : null}
        <p>© {new Date().getFullYear()} {config.brandName}</p>
        <p>
          {/* The site runs on ShipSite's free plan: the platform contract asks
              for a visible attribution link in the footer. */}
          <a href="https://shipsite.ai" rel="noopener">Made with ShipSite.ai</a>
        </p>
      </div>
      <SiteRuntime analyticsTags={config.analyticsTags} />
    </footer>
  );
}
