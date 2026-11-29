import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { richText } from "@/lib/markdown";

// The pricing page, composed from the monetization contract: two plan cards
// (Free, Pro marked most popular) with a monthly/yearly billing toggle that
// opens on yearly — the contract's default_billing. The Pro card shows
// $2.50/mo billed $29.99 yearly by default (save 16% against the $35.88 a
// monthly year costs), $2.99/mo billed monthly behind the toggle. One
// comparison table, billing FAQ. Each billing period's call to action is its
// own checkout link; both links render in the page's HTML.

type TableLike = { caption?: string; columns: string[]; rows: { cells: string[] }[]; lastCheckedAt?: string };
type Section = { id: string; title?: string; body?: string; items?: { title: string; body?: string }[]; table?: TableLike };
type PricingProps = {
  content: { h1?: string; heroText?: string; sections: Section[]; faq?: { question: string; answer: string }[] };
  config: SiteConfig;
};

// Feature lists: the approved plan-item bodies, split at their sentences.
const FREE_FEATURES = [
  "Full interactive Leonida map with all markers.",
  "All collectible checklists with checkboxes.",
  "Progress saved in your browser — no account needed.",
  "Ad-supported pages.",
];
const PRO_FEATURES = [
  "Everything in Free, ad-free.",
  "Cloud sync: your checklist progress follows you across up to 10 devices.",
  "One account for all your devices.",
];

// The Pro column of the comparison table, from the same contract facts.
const PRO_COLUMN: Record<string, string> = {
  Price: "$2.99/mo, or $29.99/yr",
  Ads: "Ad-free",
  "Progress storage": "Synced across up to 10 devices",
  "Map and checklists": "Full",
};

function formatDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export default function PricingPage({ content, config }: PricingProps) {
  const plans = content.sections[0];
  const compare = content.sections[1];
  const table = compare?.table;
  const checkedAt = table?.lastCheckedAt;

  return (
    <>
      <SiteHeader config={config} path="/pricing/" />
      <main id="main" tabIndex={-1}>
        <section className="page-hero">
          <div className="container">
            <h1>{content.h1}</h1>
            <p className="lead">{content.heroText}</p>
          </div>
        </section>

        <section className="container pricing-grid" id="plans">
          <div>
            {plans ? (
              <div className="plan-section-head">
                <h2>{plans.title}</h2>
                {plans.body ? <p>{richText(plans.body)}</p> : null}
              </div>
            ) : null}
            {/* Billing toggle: a radio pair, opening on yearly — the pricing
                contract's default_billing. Pure CSS, no script: both Pro
                price views and both checkout links stay in the page's HTML. */}
            <div className="billing-zone">
              <input
                type="radio"
                name="billing"
                id="billing-yearly"
                className="billing-radio"
                defaultChecked
              />
              <input type="radio" name="billing" id="billing-monthly" className="billing-radio" />
              <label className="billing-option" htmlFor="billing-yearly">
                Yearly <span className="billing-save">save 16%</span>
              </label>
              <label className="billing-option" htmlFor="billing-monthly">
                Monthly
              </label>

              <div className="plan-grid">
                <article className="plan-card">
                  <h3 className="plan-name">Free</h3>
                  <p className="plan-price">
                    <span className="price-figure">$0</span>
                  </p>
                  <ul className="plan-features">
                    {FREE_FEATURES.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                  <div className="plan-cta">
                    <a className="button-secondary" href="/">
                      Keep using it free
                    </a>
                  </div>
                </article>

                <article className="plan-card is-popular">
                  <p className="plan-badge">Most popular</p>
                  <h3 className="plan-name">Pro</h3>
                  <div className="price-yearly">
                    <p className="plan-price">
                      <span className="price-figure">$2.50</span>
                      <span className="price-unit">/mo</span>
                    </p>
                    <p className="plan-price-note">
                      <span>billed $29.99 yearly</span>
                      <span className="price-save">Save 16%</span>
                    </p>
                    <p className="price-was">
                      <s>$35.88</s> if paid monthly over a year
                    </p>
                  </div>
                  <div className="price-monthly">
                    <p className="plan-price">
                      <span className="price-figure">$2.99</span>
                      <span className="price-unit">/mo</span>
                    </p>
                    <p className="plan-price-note">
                      <span>billed monthly. Cancel any time.</span>
                    </p>
                  </div>
                  <ul className="plan-features">
                    {PRO_FEATURES.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                  <div className="plan-cta">
                    <a
                      className="button-primary price-yearly"
                      href="/api/pay/checkout?plan=pro-annual"
                      data-shipsite-checkout
                      data-product="pro-annual"
                    >
                      Get Pro yearly
                    </a>
                    <a
                      className="button-primary price-monthly"
                      href="/api/pay/checkout?plan=pro"
                      data-shipsite-checkout
                      data-product="pro"
                    >
                      Get Pro monthly
                    </a>
                  </div>
                </article>
              </div>
            </div>
            <p className="trust-line">Checkout runs on Stripe — cancel any time.</p>
            <p className="quiet-links">
              <a className="text-link" href="/api/pay/portal" data-shipsite-billing-portal rel="nofollow">
                Manage or cancel your plan
              </a>
            </p>
          </div>

          <aside className="pricing-aside">
            <figure className="home-figure">
              <img
                src="/images/console-livingroom.png"
                alt="A television and games console in a dim living room"
                width={867}
                height={1300}
                loading="lazy"
              />
              <figcaption>
                Free on every device you already own — Pro only adds the syncing.
                <span className="image-credit">Photo: Abdullah Karataş via Pexels</span>
              </figcaption>
            </figure>
          </aside>
        </section>

        {compare && table ? (
          <section className="container home-section" id="compare">
            <div className="plan-section-head">
              <h2>{compare.title}</h2>
              {compare.body ? <p>{richText(compare.body)}</p> : null}
            </div>
            <div className="compare-wrap">
              <table className="compare">
                <caption className="visually-hidden">{table.caption ?? "Free vs Pro"}</caption>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="visually-hidden">What changes</span>
                    </th>
                    {table.columns.map((column) => (
                      <th key={column} scope="col">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.cells[0]}>
                      <th scope="row">{row.cells[0]}</th>
                      <td>{row.cells[1]}</td>
                      <td>{PRO_COLUMN[row.cells[0]] ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {checkedAt ? (
              <p className="table-checked">
                Prices and limits checked <time dateTime={checkedAt}>{formatDate(checkedAt)}</time>.
              </p>
            ) : null}
          </section>
        ) : null}

        {content.faq?.length ? (
          <section className="container home-section">
            <div className="faq-col pricing-faq">
              {content.faq.map((entry) => (
                <details className="faq-item" key={entry.question}>
                  <summary>{entry.question}</summary>
                  <p>{entry.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
