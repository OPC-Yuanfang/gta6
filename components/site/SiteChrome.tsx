"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Footer, Header } from "@/components/Layout";
import Analytics from "@/components/site/Analytics";
import type { SiteConfig } from "@/lib/site-config";

// Gta6's own chrome, built on the platform's Header/Footer primitives: the
// brand mark on the left, at most four nav links plus a "More" drop-down, and
// the Pro link on the right end of the same row; on phones the links fold into
// one drawer. aria-current comes from usePathname, so it never depends on a
// page passing its own path. The footer carries every inner page in its
// columns plus the smallprint.

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const pathname = usePathname();
  const nav: { label: string; href: string }[] = config.nav ?? [];
  const row = nav.slice(0, 4);
  const more = nav.slice(4);
  const isActive = (href: string) => (currentPath ?? pathname) === href || (currentPath ?? pathname) === `${href}/`;
  const link = (item: { label: string; href: string }) => (
    <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>
      {item.label}
    </Link>
  );
  return (
    <Header
      brand={
        <Link href="/" className="brand">
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.brandLogo} alt="" className="brand-logo" />
          ) : null}
          <span className="brand-word">GTA6 Map &amp; Checklists</span>
        </Link>
      }
      links={<>{row.map(link)}</>}
      group={more.length ? { label: "More", links: <>{more.map(link)}</> } : undefined}
      actions={
        <Link href="/pricing/" className="header-pro">
          Pro
        </Link>
      }
      className="site-header"
    />
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const plausible = config.analyticsTags?.plausible;
  return (
    <>
      <Analytics src={plausible?.src} domain={plausible?.domain} />
      <Footer
        className="site-footer"
        smallprint={
          <p>
            © {new Date().getFullYear()} Gta6. Fan-made companion for Grand Theft Auto VI; not affiliated with Rockstar
            Games. <Link href="/privacy/">Privacy</Link> · <Link href="/terms/">Terms</Link> ·{" "}
            <Link href="/contact/">Contact</Link>
          </p>
        }
      >
        <div className="footer-brand">
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.brandLogo} alt="" className="brand-logo" />
          ) : null}
          <p>{config.footerNote}</p>
        </div>
        {(config.footerGroups ?? []).map((group: { title: string; links: { label: string; href: string }[] }) => (
          <div key={group.title} className="footer-col">
            <h2>{group.title}</h2>
            <ul>
              {group.links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Footer>
    </>
  );
}
