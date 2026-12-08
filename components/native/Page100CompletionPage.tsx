import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

// The 100% completion page: the requirement table is the object, the three
// category items carry it, and the walkthrough links are concrete mission
// pages, never the bare index.

export default function Page100CompletionPage({ content, config, route }: NativeRouteProps) {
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
