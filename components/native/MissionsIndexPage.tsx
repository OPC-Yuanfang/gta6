import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richText } from "@/lib/markdown";
import { uiStringsFor, formatLongDate } from "@/lib/ui-strings";
import { MISSION_GUIDES, guidePath, missionItem, missionName } from "@/lib/missions";

// The missions list: one card per mission start the checklist carries, each
// linked to its step-by-step walkthrough (frozen done-criterion D18). Every
// card's name, region, source and verification date resolve through
// LEONIDA_ITEMS, so this page can never drift from the map and the checklist.

type MissionsProps = {
  content: { h1?: string; heroText?: string };
  config: SiteConfig;
};

export default function MissionsIndexPage({ content, config }: MissionsProps) {
  const strings = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} path="/missions/" />
      <main id="main" tabIndex={-1}>
        <div className="container">
          <section className="page-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{richText(content.heroText ?? "")}</p>
            <div className="page-hero-ctas">
              <a className="quiet-link" href="/">
                Open the interactive map
              </a>
              <a className="quiet-link" href="/cheat-codes/">
                Cheat codes: what&apos;s confirmed
              </a>
              <a className="quiet-link" href="/100-completion/">
                100% completion: how to track it
              </a>
              <a className="quiet-link" href="/beginners-guide/">
                New to GTA 6? Start with the beginner&apos;s guide
              </a>
            </div>
          </section>
          <div className="mission-list">
            {MISSION_GUIDES.map((guide) => {
              const item = missionItem(guide.id);
              return (
                <section className="mission-card gta-card" key={guide.slug}>
                  <div className="mission-card-head">
                    <h2>{missionName(item)}</h2>
                    <span className="mission-card-region">{item.region}</span>
                  </div>
                  <p>{guide.summary}</p>
                  <p className="mission-card-meta">
                    {strings.map.sourceLabel}: {item.source} · Verified{" "}
                    <time dateTime={item.verified}>{formatLongDate(item.verified)}</time>
                  </p>
                  <a
                    className="mission-cta"
                    href={guidePath(guide.slug)}
                    aria-label={`Read the GTA 6 ${missionName(item)} walkthrough`}
                  >
                    Read the walkthrough
                  </a>
                </section>
              );
            })}
          </div>
          <section className="missions-sourced">
            <h2>Where these guides come from</h2>
            <p>
              {richText(
                "Every mission on this list is the same entry the checklist and the map carry: the same name, the same source, the same verification date. The walkthroughs cover exactly these starts, because those are the starts confirmed so far — nothing here is padded with rumored missions.",
              )}
            </p>
            <p>
              {richText(
                "Guides are re-checked against each patch and against new official footage, and the date on each page is the date its facts were last checked. Location evidence starts from Rockstar's own GTA VI material: the trailers, screenshots and gameplay reveals on [rockstargames.com/VI](https://www.rockstargames.com/VI). Community finds are only listed once they hold up against that baseline.",
              )}
            </p>
          </section>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
