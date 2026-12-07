import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richParagraphs, richText } from "@/lib/markdown";
import { uiStringsFor } from "@/lib/ui-strings";

// The beginners guide (/beginners-guide/): the approved copy renders as
// written, in the same family as the missions, cheat-codes and completion
// pages (page-hero, prose sections, feature-grid cards, FAQ items). This
// page is content only — no tool of its own; the hero cta hands off to the
// home map, the "where to next" cards link the tools the copy names, and
// the close links reach the neighbouring guides.

type SectionItem = { title: string; body?: string };
type Section = { id: string; title: string; body?: string; items?: SectionItem[] };
type Cta = { label: string; href: string; primary?: boolean };
type FaqEntry = { question: string; answer: string };
type BeginnersProps = {
  content: { h1?: string; heroText?: string; ctas?: Cta[]; sections: Section[]; faq?: FaqEntry[] };
  config: SiteConfig;
};

// The "where to next" cards name the site's own pages; each card links the
// page it describes, so the closing section acts as well as reads.
const ITEM_LINKS: Record<string, string> = {
  "Track collectibles on the interactive map": "/",
  "Follow the missions list": "/missions/",
  "Watch your 100% gap": "/100-completion/",
};

export default function BeginnersGuidePage({ content, config }: BeginnersProps) {
  const strings = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} path="/beginners-guide/" />
      <main id="main" tabIndex={-1} className="beginners-page">
        <div className="container">
          <section className="page-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{richText(content.heroText ?? "")}</p>
            <div className="page-hero-ctas">
              {(content.ctas ?? []).map((cta) =>
                cta.primary ? (
                  <a key={cta.label} className="button-primary" href={cta.href}>
                    {cta.label}
                  </a>
                ) : (
                  <a key={cta.label} className="quiet-link" href={cta.href}>
                    {cta.label}
                  </a>
                ),
              )}
            </div>
          </section>
        </div>

        {content.sections.map((section) => (
          <section className="home-section" id={section.id} key={section.id}>
            <div className="container">
              <h2>{section.title}</h2>
              {section.body ? <div className="prose-body">{richParagraphs(section.body)}</div> : null}
              {section.items?.length ? (
                <div className="feature-grid">
                  {section.items.map((item) => {
                    const href = ITEM_LINKS[item.title];
                    const card = (
                      <>
                        <h3>{item.title}</h3>
                        {item.body ? <p>{richText(item.body)}</p> : null}
                      </>
                    );
                    return href ? (
                      <a className="feature-card feature-card-link" key={item.title} href={href}>
                        {card}
                      </a>
                    ) : (
                      <div className="feature-card" key={item.title}>
                        {card}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </section>
        ))}

        {content.faq?.length ? (
          <section className="container home-section faq-band">
            <div className="faq-col">
              <h2 className="faq-heading">{strings.faqHeading}</h2>
              {content.faq.map((entry) => (
                <details className="faq-item" key={entry.question}>
                  <summary>{entry.question}</summary>
                  <p>{richText(entry.answer)}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <div className="container">
          <div className="cheat-related">
            <a className="quiet-link" href="/">
              Open the interactive map &amp; checklists
            </a>
            <a className="quiet-link" href="/missions/">
              Browse the mission walkthroughs
            </a>
            <a className="quiet-link" href="/cheat-codes/">
              Every confirmed cheat code
            </a>
            <a className="quiet-link" href="/100-completion/">
              Track your 100% completion
            </a>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
