import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContentSections, Ctas, DataTable, FaqList } from "./Content";
import RichText, { richLine } from "./RichText";

// The missions index: every walkthrough the site carries in one table, the
// how-to-use steps that explain the shared checklist, and the FAQ.

export default function MissionsPage({ content, config, route }: NativeRouteProps) {
  const closing = content.sections[content.sections.length - 1];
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
          {content.sections.map((section) => (
            <div key={section.id} className="mission-sec">
              {section.table ? (
                <section id={section.id}>
                  <h2>{section.title}</h2>
                  <p className="section-lead">{richLine(section.body)}</p>
                  <DataTable table={section.table} />
                </section>
              ) : (
                <ContentSections sections={[section]} />
              )}
            </div>
          ))}
        </Container>

        <FaqList items={content.faq ?? []} />

        <div id="start-tracking" className="closing-sec"><Container>
          <h2>{closing.title}</h2>
          <RichText body={closing.body} className="section-lead" />
          <Ctas ctas={content.ctas ?? []} className="closing-ctas" />
        </Container></div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
