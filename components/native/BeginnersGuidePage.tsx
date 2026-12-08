import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

// The beginner's guide: a step-ordered article. The guide's steps carry the
// page; the map is a link out, not a second tool here.

export default function BeginnersGuidePage({ content, config, route }: NativeRouteProps) {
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
