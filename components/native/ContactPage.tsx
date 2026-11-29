import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import ContactForm from "@/components/site/ContactForm";
import { richText } from "@/lib/markdown";
import { uiStringsFor, formatLongDate } from "@/lib/ui-strings";

// The contact page: the working message form lands where the eye lands, with
// what-to-write guidance beside it and an honest not-covered list. The form
// posts to the site's Worker, which stores the message in D1.

type SectionItem = { title: string; body?: string };
type Section = { id: string; title?: string; body?: string; items?: SectionItem[] };
type Cta = { label: string; href: string };
type ContactProps = {
  content: { h1?: string; heroText?: string; ctas?: Cta[]; sections: Section[]; schema?: { dateModified?: string } };
  config: SiteConfig;
};

export default function ContactPage({ content, config }: ContactProps) {
  const strings = uiStringsFor(config.language);
  const docDate = content.schema?.dateModified;
  const whatToWrite = content.sections[0];
  const notCovered = content.sections[1];

  return (
    <>
      <SiteHeader config={config} path="/contact/" />
      <main id="main" tabIndex={-1}>
        <article>
          <section className="page-hero">
            <div className="container">
              <h1>{content.h1}</h1>
              <p className="lead">{richText(content.heroText ?? "")}</p>
            {docDate ? (
              <p className="doc-meta">
                {strings.docUpdated}{" "}
                <time dateTime={docDate}>{formatLongDate(docDate)}</time>
              </p>
            ) : null}
              <div className="page-hero-ctas">
                {(content.ctas ?? []).map((cta) => (
                  <a key={cta.label} className="quiet-link" href={cta.href}>
                    {cta.label}
                  </a>
                ))}
              </div>
            </div>
          </section>

          <section className="container">
            <div className="contact-grid">
              <ContactForm language={config.language} />
              {whatToWrite ? (
                <div className="side-blocks" id={whatToWrite.id}>
                  <h2>{whatToWrite.title}</h2>
                  {whatToWrite.body ? <p>{richText(whatToWrite.body)}</p> : null}
                  {(whatToWrite.items ?? []).map((item) => (
                    <div className="side-block" key={item.title}>
                      <h3>{item.title}</h3>
                      {item.body ? <p>{richText(item.body)}</p> : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>

          {notCovered ? (
            <section className="container home-section" id={notCovered.id}>
              <div className="not-covered-grid">
                <div>
                  <h2>{notCovered.title}</h2>
                  {notCovered.body ? <p>{richText(notCovered.body)}</p> : null}
                </div>
                <figure className="home-figure">
                  <img
                    src="/images/folded-street-map.png"
                    alt="A folded paper street map lying on a table"
                    width={1880}
                    height={1253}
                    loading="lazy"
                  />
                  <figcaption>
                    Found a wrong spot on ours? That is exactly what this page is for.
                    <span className="image-credit">Photo: Marina Leonova via Pexels</span>
                  </figcaption>
                </figure>
              </div>
            </section>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
