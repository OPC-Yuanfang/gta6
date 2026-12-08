import { Container } from "@/components/Layout";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { UiStrings } from "@/lib/ui-strings";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import MissionTracker, { type Objective } from "./MissionTracker";
import { ContentSections, Ctas, FaqList } from "./Content";
import RichText from "./RichText";

// A mission walkthrough: the answer first, then the approved sections in
// content order, with the mission's own checklist tool slotted into the
// section the wrapper names (toolAfter), then the FAQ.

export type MissionSpec = {
  name: string;
  storageKey: string;
  objectives: Objective[];
};

export default function WalkthroughPage({
  content,
  config,
  route,
  strings,
  mission,
  toolAfter,
}: {
  content: PageContent;
  config: SiteConfig;
  route: { path: string };
  strings: UiStrings;
  mission: MissionSpec;
  toolAfter: string;
}) {
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <Container>
            <p className="crumb">
              <a href="/missions/">Missions</a> · {mission.name}
            </p>
            <h1>{content.h1}</h1>
            <RichText body={content.heroText} className="hero-lede" />
            <Ctas ctas={content.ctas ?? []} />
          </Container>
        </div>

        <Container className="page-body">
          {content.sections.map((section) => (
            <div key={section.id}>
              <ContentSections sections={[section]} />
              {section.id === toolAfter ? (
                <div className="tool-sec" id="tool">
                  <MissionTracker strings={strings} objectives={mission.objectives} storageKey={mission.storageKey} missionName={mission.name} />
                  <p className="example-credit" data-shipsite-example-credit>
                    Example progress file: {mission.name}&apos;s checklist plus map ids, released under CC0 — swap in your
                    own export any time.
                  </p>
                </div>
              ) : null}
            </div>
          ))}
        </Container>

        <FaqList items={content.faq ?? []} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
