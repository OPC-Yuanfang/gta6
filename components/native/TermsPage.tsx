import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richText } from "@/lib/markdown";
import { uiStringsFor, formatLongDate } from "@/lib/ui-strings";

// The terms of service: plain terms in the site's own system, the sections in
// their approved order, the non-affiliation statement standing as its own
// section.

type Section = { id: string; title?: string; body?: string };
type TermsProps = {
  content: { h1?: string; heroText?: string; sections: Section[]; schema?: { dateModified?: string } };
  config: SiteConfig;
};

export default function TermsPage({ content, config }: TermsProps) {
  const strings = uiStringsFor(config.language);
  const docDate = content.schema?.dateModified;
  return (
    <>
      <SiteHeader config={config} path="/terms/" />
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
