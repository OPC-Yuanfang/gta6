import { Closing, Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import LeonidaMapTool from "./LeonidaMapTool";
import RichText, { richLine } from "./RichText";
import { ContentSections } from "./Content";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { ReactNode } from "react";

// The home page, tool-first: the h1 line, then the map console as the whole
// first screen's object, then the intro and the sections in content order.

export default function HomePage({ content, config, route }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const [first, ...rest] = content.sections;
  const closing = rest[rest.length - 1];
  const beforeClosing = rest.slice(0, -1);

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
        <div className="tool-sec" id="tool">
          <Container>
            <h1 className="tool-h1">{content.h1}</h1>
            <h2 className="sr-only">{first.title}</h2>
            <LeonidaMapTool strings={strings} />
            <p className="example-credit" data-shipsite-example-credit>
              Example progress file: 12 demo ticks for this map, released under CC0 — replace it with your own export
              any time.
            </p>
          </Container>
        </div>

        <Container className="page-body">
          <div className="hero-intro">
            <RichText body={content.heroText} className="hero-lede" />
            <div className="hero-ctas">{ctas}</div>
          </div>
          <ContentSections sections={beforeClosing} />
        </Container>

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
