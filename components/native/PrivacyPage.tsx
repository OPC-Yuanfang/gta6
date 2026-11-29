import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richText } from "@/lib/markdown";
import { uiStringsFor, formatLongDate } from "@/lib/ui-strings";

// The privacy policy: a plain, readable document in the site's own system —
// one reading column, no tables, no imagery.

type Section = { id: string; title?: string; body?: string };
type Cta = { label: string; href: string };
type PrivacyProps = {
  content: { h1?: string; heroText?: string; ctas?: Cta[]; sections: Section[]; schema?: { dateModified?: string } };
  config: SiteConfig;
};

export default function PrivacyPage({ content, config }: PrivacyProps) {
  const strings = uiStringsFor(config.language);
  const docDate = content.schema?.dateModified;
  return (
    <>
      <SiteHeader config={config} path="/privacy/" />
      <main id="main" tabIndex={-1}>
        <div className="container">
          <section className="page-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{richText(content.heroText ?? "")}</p>
            {docDate ? (
              <p className="doc-meta">
                {strings.docUpdated}{" "}
                <time dateTime={docDate}>{formatLongDate(docDate)}</time>
              </p>
            ) : null}
            {content.ctas?.length ? (
              <div className="page-hero-ctas">
                {content.ctas.map((cta) => (
                  <a key={cta.label} className="quiet-link" href={cta.href}>
                    {cta.label}
                  </a>
                ))}
              </div>
            ) : null}
          </section>
          <article className="legal-body">
            {content.sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                {section.body ? <p>{richText(section.body)}</p> : null}
              </section>
            ))}
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
