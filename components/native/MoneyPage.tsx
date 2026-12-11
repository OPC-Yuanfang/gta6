import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import LeonidaMapTool from "./LeonidaMapTool";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";

// The money guide: the approved copy first — ways to make money, grouped by
// phase — then the map preset to the money-making layer (robberies), then
// the FAQ. The tool is the site's real map, preset for this page's job.

export default function MoneyPage({ content, config, route }: NativeRouteProps) {
  const strings = uiStringsFor("en");

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <Container>
            <h1>{content.h1}</h1>
            <RichText body={content.heroText} className="hero-lede" />
            <Ctas ctas={content.ctas ?? []} />
          </Container>
        </div>
        <Container className="page-body">
          <ContentSections sections={content.sections} />
        </Container>
        <div className="tool-sec" id="tool">
          <Container>
            <LeonidaMapTool strings={strings} initialFilter="robberies" />
          </Container>
        </div>
        <Container className="faq-sec">
          <FaqList items={content.faq ?? []} />
        </Container>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
