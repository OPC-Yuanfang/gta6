import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

// The collectibles guide: same family as /cheat-codes/ and /beginners-guide/ —
// header, hero, the content sections, FAQ, footer. The copy in
// content/collectibles.json is rendered as approved.

export default function CollectiblesPage({ content, config, route }: NativeRouteProps) {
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
        <Container className="faq-sec">
          <FaqList items={content.faq ?? []} />
        </Container>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
