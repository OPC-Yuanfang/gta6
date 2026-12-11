import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";
import CollectiblesChecklist from "./CollectiblesChecklist";

// The collectibles page, tool-first: the h1, then the checklist tool —
// tickable rows per type — then the intro and reference sections.

export default function CollectiblesPage({ content, config, route }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const checklistSection = content.sections.find((s) => s.id === "checklist")!;
  const rest = content.sections.filter((s) => s.id !== "checklist");

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero hero-plain">
          <Container>
            <h1>{content.h1}</h1>
          </Container>
        </div>

        <div className="tool-sec" id={checklistSection.id}>
          <Container>
            {checklistSection ? <h2 className="sr-only">{checklistSection.title}</h2> : null}
            <CollectiblesChecklist strings={strings} />
            {checklistSection ? (
              <div className="section-lead"><RichText body={checklistSection.body} /></div>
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
