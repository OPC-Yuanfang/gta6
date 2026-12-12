import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { ContentSections, FaqList, type PageCta } from "./Content";
import RichText, { richLine } from "./RichText";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import WeeklyUseCount from "@/components/WeeklyUseCount";

// Pricing: two plan cards side by side, each one straight to its own Stripe
// checkout, then the comparison table and the FAQ. No essay.

type PlanItem = { title: string; body: string };
const PLAN_PRODUCTS: string[] = ["pro", "pro-yearly"];

function PlanCards({ items, ctas }: { items: PlanItem[]; ctas: PageCta[] }) {
  return (
    <div className="plan-grid">
      {items.map((item, i) => {
        const product = PLAN_PRODUCTS[i] ?? "pro";
        const cta = ctas.find((c) => c.product === product) ?? ctas[0];
        return (
          <div className="plan-card" key={product} data-plan={product}>
            <h3>{item.title}</h3>
            <p>{richLine(item.body)}</p>
            <span
              className={cta?.primary ? "button-ghost cta-soon" : "button-ghost cta-soon"}
              aria-disabled="true"
              title="Paid plans launch soon — nothing to buy today"
            >
              {cta?.label ? `${cta.label} · coming soon` : "Coming soon"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function PricingPage({ content, config, route }: NativeRouteProps) {
  const plans = content.sections.find((s) => s.id === "plans");
  const rest = content.sections.filter((s) => s.id !== "plans");
  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <Container>
            <h1>{content.h1}</h1>
            <RichText body={content.heroText} className="hero-lede" />
          </Container>
        </div>
        <Container className="page-body">
          {plans ? (
            <section id={plans.id} className="content-sec">
              <h2>{plans.title}</h2>
              <p className="sec-lead">{richLine(plans.body)}</p>
              <PlanCards items={plans.items ?? []} ctas={content.ctas ?? []} />
              <p className="plan-note">
                Refunds and cancellation, beside the price: ask within 14 days of a charge, before you have used the
                paid allowance it covers, and you get a full refund — and you can cancel anytime, keeping everything
                Insider gives you until the period you paid for ends. Full terms on the{" "}
                <a href="/refund/">refund &amp; cancellation page</a>.
              </p>
              <WeeklyUseCount />
            </section>
          ) : null}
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
