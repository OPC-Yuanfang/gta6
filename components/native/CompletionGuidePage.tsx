import type { PageImage } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richParagraphs, richText } from "@/lib/markdown";
import { uiStringsFor } from "@/lib/ui-strings";

// The 100% completion guide (/100-completion/): the approved copy renders as
// written, in the same family as the missions and cheat-codes pages
// (page-hero, prose sections, feature-grid cards, FAQ items). This page is
// content only — no tool of its own; the hero ctas hand off to the home
// tracker and the mission walkthroughs, and the close links back to both.

type SectionItem = { title: string; body?: string };
type Section = { id: string; title: string; body?: string; items?: SectionItem[]; image?: PageImage };
type Cta = { label: string; href: string; primary?: boolean };
type FaqEntry = { question: string; answer: string };
type CompletionProps = {
  content: { h1?: string; heroText?: string; ctas?: Cta[]; sections: Section[]; faq?: FaqEntry[] };
  config: SiteConfig;
};

export default function CompletionGuidePage({ content, config }: CompletionProps) {
  const strings = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} path="/100-completion/" />
      <main id="main" tabIndex={-1} className="completion-page">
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
              {section.image ? (
                <figure className="prose-figure">
                  <img
                    src={section.image.src}
                    alt={section.image.alt}
                    width={section.image.width}
                    height={section.image.height}
                    loading="lazy"
                  />
                  {section.image.caption ? (
                    <figcaption>
                      {section.image.caption}
                      {section.image.credit ? <span className="image-credit">{section.image.credit}</span> : null}
                    </figcaption>
                  ) : null}
                </figure>
              ) : null}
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
              Open the tracker on the home map
            </a>
            <a className="quiet-link" href="/missions/">
              Browse the mission walkthroughs
            </a>
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
