import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import LeonidaCard from "@/components/native/LeonidaCard";
import { fillTemplate, uiStringsFor, formatLongDate } from "@/lib/ui-strings";
import { richParagraphs, richText } from "@/lib/markdown";
import { LEONIDA_ITEMS } from "@/lib/leonida-data";

// The home page: poster headline + the bounded tool card (map over checklist)
// on the first screen, then the approved sections in their array order.

type SectionItem = { title: string; body?: string };
type Section = { id: string; title?: string; body?: string; items?: SectionItem[] };
type Cta = { label: string; href: string; primary?: boolean };
type FaqEntry = { question: string; answer: string };
type HomeProps = {
  content: { h1?: string; heroText?: string; ctas?: Cta[]; sections: Section[]; faq?: FaqEntry[]; schema?: { dateModified?: string } };
  config: SiteConfig;
};

// Planned imagery, with the alt/caption/credit the asset plan recorded.
const HERO_BG = { src: "/images/leonida-dusk-hero.png", width: 1733, height: 1300 };
const INTRO_IMAGE = {
  src: "/images/second-screen-phone.png",
  width: 867,
  height: 1300,
  alt: "A hand holding a phone beside a sofa, evening light",
  caption: "Built for the way most players actually track collectibles: phone in hand, game on the screen behind.",
  credit: "Photo: Tima Miroshnichenko via Pexels",
};
const CHECKLIST_IMAGE = {
  src: "/images/checklist-paper.png",
  width: 1880,
  height: 1058,
  alt: "Hands marking a paper checklist with a pen",
  caption: "A checklist is a personal thing — on this site yours stays on your device.",
  credit: "Photo: Jakub Zerdzicki via Pexels",
};
const BAND_IMAGE = {
  src: "/images/night-drive-palms.png",
  width: 1880,
  height: 1129,
  alt: "Palm trees along a road at night under warm streetlights",
  caption: "Leonida at the hour most collection runs happen.",
  credit: "Photo: Dem Ro via Pexels",
};

export default function HomePage({ content, config }: HomeProps) {
  const strings = uiStringsFor(config.language);
  const docDate = content.schema?.dateModified;
  const intro = content.sections[0];
  const toolSection = content.sections[1];
  const privacySection = content.sections[2];

  return (
    <>
      <SiteHeader config={config} path="/" />
      <main id="main" tabIndex={-1}>
        <section className="home-hero">
          <img
            className="hero-bg"
            src={HERO_BG.src}
            alt=""
            width={HERO_BG.width}
            height={HERO_BG.height}
            aria-hidden="true"
          />
          <div className="hero-scrim" aria-hidden="true" />
          <div className="container home-hero-grid">
            <div className="home-hero-copy">
              <h1>{content.h1}</h1>
              <p className="lead">{richText(content.heroText ?? "")}</p>
              <div className="home-ctas">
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
              <p className="home-status">{fillTemplate(strings.home.statusLine, { count: LEONIDA_ITEMS.length })}</p>
            </div>
            <LeonidaCard strings={strings} />
          </div>
        </section>

        {intro ? (
          <section className="home-section" id={intro.id}>
            <div className="container home-split">
              <div className="home-prose">
                <h2>{intro.title}</h2>
                {intro.body ? <div className="prose-body">{richParagraphs(intro.body)}</div> : null}
                {docDate ? (
                  <p className="doc-meta">
                    {strings.homeUpdated}{" "}
                    <time dateTime={docDate}>{formatLongDate(docDate)}</time>
                  </p>
                ) : null}
              </div>
              <figure className="home-figure home-figure-crop">
                <img
                  src={INTRO_IMAGE.src}
                  alt={INTRO_IMAGE.alt}
                  width={INTRO_IMAGE.width}
                  height={INTRO_IMAGE.height}
                  loading="lazy"
                />
                <figcaption>
                  {INTRO_IMAGE.caption}
                  <span className="image-credit">{INTRO_IMAGE.credit}</span>
                </figcaption>
              </figure>
            </div>
          </section>
        ) : null}

        {toolSection ? (
          <section className="home-section" id={toolSection.id}>
            <div className="container">
              <div className="home-prose">
                <h2>{toolSection.title}</h2>
                {toolSection.body ? <div className="prose-body">{richParagraphs(toolSection.body)}</div> : null}
              </div>
              <div className="feature-grid">
                {(toolSection.items ?? []).map((item) => (
                  <div className="feature-card" key={item.title}>
                    <h3>{item.title}</h3>
                    {item.body ? <p>{richText(item.body)}</p> : null}
                  </div>
                ))}
              </div>
              <p className="quiet-links">
                <a className="quiet-link" href="/cheat-codes/">
                  GTA 6 cheat codes: what&apos;s confirmed and how to use them
                </a>
              </p>
            </div>
          </section>
        ) : null}

        <figure className="home-figure home-band">
          <div className="container">
            <img
              src={BAND_IMAGE.src}
              alt={BAND_IMAGE.alt}
              width={BAND_IMAGE.width}
              height={BAND_IMAGE.height}
              loading="lazy"
            />
            <figcaption>
              {BAND_IMAGE.caption}
              <span className="image-credit">{BAND_IMAGE.credit}</span>
            </figcaption>
          </div>
        </figure>

        {privacySection ? (
          <section className="home-section" id={privacySection.id}>
            <div className="container home-split reverse">
              <figure className="home-figure">
                <img
                  src={CHECKLIST_IMAGE.src}
                  alt={CHECKLIST_IMAGE.alt}
                  width={CHECKLIST_IMAGE.width}
                  height={CHECKLIST_IMAGE.height}
                  loading="lazy"
                />
                <figcaption>
                  {CHECKLIST_IMAGE.caption}
                  <span className="image-credit">{CHECKLIST_IMAGE.credit}</span>
                </figcaption>
              </figure>
              <div className="home-prose">
                <h2>{privacySection.title}</h2>
                {privacySection.body ? <div className="prose-body">{richParagraphs(privacySection.body)}</div> : null}
              </div>
            </div>
          </section>
        ) : null}

        <section className="container home-closing">
          <p>The map is open at the top of this page — every marker sourced and dated.</p>
          <a className="button-primary" href="#tool">Find my next marker</a>
        </section>

        {content.faq?.length ? (
          <section className="container home-section faq-band">
            <div className="faq-band-grid">
              <h2 className="faq-heading">{strings.faqHeading}</h2>
              <div className="faq-col">
              {content.faq.map((entry) => (
                <details className="faq-item" key={entry.question}>
                  <summary>{entry.question}</summary>
                  <p>{richText(entry.answer)}</p>
                </details>
              ))}
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
