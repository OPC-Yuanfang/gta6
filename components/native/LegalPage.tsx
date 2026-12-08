import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { ContentSections } from "./Content";
import RichText from "./RichText";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

// Legal pages (privacy, terms): the document is the object. Long reading
// column, no CTAs, no FAQ theatrics.

export default function LegalPage({ content, config, route }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero hero-plain">
          <Container>
            <h1>{content.h1}</h1>
          </Container>
        </div>
        <Container className="page-body legal-body">
          <ContentSections sections={content.sections} />
        </Container>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export function PrivacyPage(props: NativeRouteProps) {
  return <LegalPage {...props} />;
}
