import { Closing, Container, Points, Section } from "@/components/Layout";
import LeonidaMapTool from "./LeonidaMapTool";
import RichText, { richLine } from "./RichText";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { NativeRouteProps } from "./registry";
import type { ReactNode } from "react";

// The home page: the hero band, then the map + checklist console as the whole
// first screen's object, then the page's sections in content order.

export default function HomePage({ content, config, route }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const [first, ...rest] = content.sections;
  const closing = rest[rest.length - 1];

  const ctas: ReactNode = (
    <>
      {(content.ctas ?? []).map((cta) => (
        <a key={cta.href} href={cta.href} className={cta.primary ? "button-primary" : "button-ghost"}>
          {cta.label}
        </a>
      ))}
    </>
  );

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <Container>
            <h1>{content.h1}</h1>
            <RichText body={content.heroText} className="hero-lede" />
            <div className="hero-ctas">{ctas}</div>
          </Container>
        </div>

        <div className="tool-sec" id="tool">
          <Container>
            <h2 className="sr-only">{first.title}</h2>
            <LeonidaMapTool strings={strings} />
            <p className="example-credit" data-shipsite-example-credit>
              Example progress file: 12 demo ticks for this map, released under CC0 — replace it with your own export
              any time.
            </p>
          </Container>
        </div>

        {rest.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.id === closing.id ? undefined : <>{richLine(section.body)}</>}>
            {section.items ? (
              <Points
                items={section.items.map((item: { title: string; body: string }) => ({
                  title: item.title,
                  text: <RichText body={item.body} />,
                }))}
              />
            ) : section.id === closing.id ? (
              <RichText body={section.body} />
            ) : null}
          </Section>
        ))}

        <Container className="faq-sec">
          <h2>Questions people ask</h2>
          <dl className="faq">
            {(content.faq ?? []).map((item: { question: string; answer: string }) => (
              <div key={item.question} className="faq-item">
                <dt>{item.question}</dt>
                <dd>{richLine(item.answer)}</dd>
              </div>
            ))}
          </dl>
        </Container>

        <Closing id="start-tracking" title={closing.title} line={<>{richLine(closing.body)}</>} action={ctas} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
