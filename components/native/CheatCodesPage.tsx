import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richParagraphs, richText } from "@/lib/markdown";
import { uiStringsFor } from "@/lib/ui-strings";
import CheatChecklist from "./CheatChecklist";

// The cheat-codes companion page (/cheat-codes/): the approved copy renders
// as written, in the same family as the missions pages (page-hero, prose
// sections, feature-grid cards, FAQ items). The checklist section renders
// through the same tickable row pattern the home checklist uses (check-row
// button + pin-box, localStorage, no account), because the copy promises
// ticking, a per-code status, and local-only saving.

type SectionItem = { title: string; body?: string };
type Section = { id: string; title: string; body?: string; items?: SectionItem[] };
type Cta = { label: string; href: string; primary?: boolean };
type FaqEntry = { question: string; answer: string };
type CheatProps = {
  content: { h1?: string; heroText?: string; ctas?: Cta[]; sections: Section[]; faq?: FaqEntry[] };
  config: SiteConfig;
};

export default function CheatCodesPage({ content, config }: CheatProps) {
  const strings = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} path="/cheat-codes/" />
      <main id="main" tabIndex={-1} className="cheat-page">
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

        {content.sections.map((section) =>
          section.id === "cheat-checklist" ? (
            <section className="home-section" id={section.id} key={section.id}>
              <div className="container">
                <h2>{section.title}</h2>
                {section.body ? <div className="prose-body">{richParagraphs(section.body)}</div> : null}
                <CheatChecklist items={section.items ?? []} />
              </div>
            </section>
          ) : (
            <section className="home-section" id={section.id} key={section.id}>
              <div className="container">
                <h2>{section.title}</h2>
                {section.body ? <div className="prose-body">{richParagraphs(section.body)}</div> : null}
                {section.items?.length ? (
                  <div className="feature-grid">
                    {section.items.map((item) => (
                      <div className="feature-card" key={item.title}>
                        <h3>{item.title}</h3>
                        {item.body ? <p>{richText(item.body)}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>
          ),
        )}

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
            <a className="quiet-link" href="/beginners-guide/">
              New to GTA 6? Start with the beginner&apos;s guide
            </a>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
