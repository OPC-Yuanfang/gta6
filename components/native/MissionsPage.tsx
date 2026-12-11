import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";
import MissionsLedger from "./MissionsLedger";

// The missions index, tool-first: the h1, then the ledger — the story
// missions in order, tickable — then the intro and how-to sections.

export default function MissionsPage({ content, config, route }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const listSection = content.sections.find((s) => s.id === "list")!;
  const rest = content.sections.filter((s) => s.id !== "list");

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero hero-plain">
          <Container>
            <h1>{content.h1}</h1>
          </Container>
        </div>

        <div className="tool-sec" id={listSection.id}>
          <Container>
            {listSection ? <h2 className="sr-only">{listSection.title}</h2> : null}
            <MissionsLedger strings={strings} />
            {listSection ? (
              <div className="section-lead"><RichText body={listSection.body} /></div>
            ) : null}
          </Container>
        </div>

        <Container className="page-body">
          <div className="hero-intro">
            <RichText body={content.heroText} className="hero-lede" />
            <Ctas ctas={content.ctas ?? []} />
          </div>
          <ContentSections sections={rest} />
        </Container>

        <Container className="faq-sec">
          <FaqList items={content.faq ?? []} />
        </Container>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
