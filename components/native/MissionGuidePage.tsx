import type { Route, SiteConfig } from "@/lib/site-config";
import { normalizeRoutePath } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richText } from "@/lib/markdown";
import { uiStringsFor, formatLongDate } from "@/lib/ui-strings";
import { MISSION_GUIDES, guideBySlug, guidePath, missionItem, missionName } from "@/lib/missions";

// One mission's step-by-step walkthrough (frozen done-criterion D18: a
// visitor stuck on a mission finds its play, from the checklist row that
// links here). The mission identity renders from LEONIDA_ITEMS, the same
// source the checklist row and the map popup read, so name, source and
// verification date always agree across the site.

type GuideProps = {
  route: Route;
  content: { h1?: string };
  config: SiteConfig;
};

export default function MissionGuidePage({ route, content, config }: GuideProps) {
  const strings = uiStringsFor(config.language);
  const slug = normalizeRoutePath(route.path).split("/")[2] ?? "";
  const found = guideBySlug(slug);
  if (!found) return null;
  const { guide, item } = found;
  const others = MISSION_GUIDES.filter((entry) => entry.slug !== guide.slug);
  return (
    <>
      <SiteHeader config={config} path={route.path} />
      <main id="main" tabIndex={-1}>
        <div className="container">
          <nav className="crumb" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span aria-hidden="true"> / </span>
            <a href="/missions/">Missions list</a>
            <span aria-hidden="true"> / </span>
            <span aria-current="page">{missionName(item)}</span>
          </nav>
          <section className="page-hero">
            <h1>{content.h1}</h1>
            <p className="lead">{guide.summary}</p>
            <p className="mission-identity">
              {item.category}, {item.region} · {strings.map.sourceLabel}: {item.source} · Verified{" "}
              <time dateTime={item.verified}>{formatLongDate(item.verified)}</time>
            </p>
            <div className="page-hero-ctas">
              <a className="quiet-link" href="/">
                Track it on the interactive map
              </a>
            </div>
          </section>
          <article className="legal-body mission-guide-body">
            <section id="before">
              <h2>Before you start</h2>
              <ul>
                {guide.before.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
            <section id="steps">
              <h2>Step by step</h2>
              <ol className="mission-steps">
                {guide.steps.map((step) => (
                  <li key={step.title}>
                    <strong>{step.title}.</strong> {step.body}
                  </li>
                ))}
              </ol>
              <figure className="prose-figure">
                <img
                  src={`/images/diagrams/${guide.slug}-route.png`}
                  alt={`Route diagram: the six steps of the GTA 6 ${missionName(item)} walkthrough in numbered order`}
                  width={2120}
                  height={1040}
                  loading="lazy"
                />
                <figcaption>
                  The six steps in order, as this walkthrough plays them — full detail and the stuck-list below.
                  <span className="image-credit">Diagram: drawn from this walkthrough&apos;s own steps.</span>
                </figcaption>
              </figure>
            </section>
            <section id="stuck">
              <h2>Stuck? Work down this list</h2>
              <ul>
                {guide.stuck.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
            <section id="source">
              <h2>Source and verification</h2>
              <p>
                {richText(
                  `This guide pairs with the \u201c${item.name}\u201d row on the checklist, and its facts carry the same source and verification date as that row and the map marker: ${item.source}, verified ${formatLongDate(item.verified)}.`,
                )}
              </p>
              <p>
                {richText(
                  "Location evidence starts from Rockstar's own GTA VI material: the trailers, screenshots and gameplay reveals on [rockstargames.com/VI](https://www.rockstargames.com/VI). Guides are re-checked against patches and new official footage, and the date above is the date this mission's facts were last checked.",
                )}
              </p>
            </section>
            <section id="more">
              <h2>Other mission walkthroughs</h2>
              <ul>
                {others.map((other) => {
                  const otherItem = missionItem(other.id);
                  return (
                    <li key={other.slug}>
                      <a href={guidePath(other.slug)}>GTA 6 {missionName(otherItem)} walkthrough</a>
                    </li>
                  );
                })}
              </ul>
            </section>
          </article>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
