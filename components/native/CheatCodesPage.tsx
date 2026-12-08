import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

// Cheat codes: a reference page. The codes table is the object; everything
// else is one short intro, how to use them, and the FAQ.

export default function CheatCodesPage({ content, config, route }: NativeRouteProps) {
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
