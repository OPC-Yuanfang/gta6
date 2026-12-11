import Link from "next/link";
import type { ReactNode } from "react";
import { Points, Section } from "@/components/Layout";
import RichText, { richLine } from "./RichText";

// Shared copy blocks. Every block renders approved copy through RichText /
// richLine, so links in the frozen copy become real anchors and no raw
// markdown ever prints as text.

export type PageCta = { label: string; href: string; primary?: boolean; action?: string; product?: string };

export function Ctas({ ctas, className }: { ctas: PageCta[]; className?: string }) {
  return (
    <div className={className ?? "hero-ctas"}>
      {(ctas ?? []).map((cta) => {
        // Free-first launch: no checkout controls anywhere until payments
        // connect. A paid CTA in the copy renders as a quiet "coming soon".
        if (cta.action === "checkout" && cta.product) {
          return (
            <span key={cta.product} className="button-ghost cta-soon" aria-disabled="true">
              Coming soon
            </span>
          );
        }
        return (
          <Link key={cta.href} href={cta.href} className={cta.primary ? "button-primary" : "button-ghost"}>
            {cta.label}
          </Link>
        );
      })}
    </div>
  );
}

type Table = {
  caption?: string;
  columns: string[];
  rows: { cells: string[] }[];
  lastCheckedAt?: string;
};

export function DataTable({ table, className }: { table: Table; className?: string }) {
  return (
    <div className={className ?? "table-wrap"}>
      <table className="data-table">
        {table.caption ? (
          <caption>
            {table.caption}
            {table.lastCheckedAt ? (
              <>
                {" "}
                · <time dateTime={table.lastCheckedAt}>checked {table.lastCheckedAt}</time>
              </>
            ) : null}
          </caption>
        ) : null}
        <thead>
          <tr>
            {table.columns.map((col) => (
              <th key={col} scope="col">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => (
                <td key={j}>{richLine(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type Step = { title?: string; body: string };

export function StepsList({ steps }: { steps: Step[] }) {
  return (
    <ol className="steps-list">
      {steps.map((step, i) => (
        <li key={i}>
          {step.title ? <strong>{step.title}</strong> : null}
          <RichText body={step.body} />
        </li>
      ))}
    </ol>
  );
}

export function FaqList({ items, title }: { items: { question: string; answer: string }[]; title?: string }) {
  if (!items || items.length === 0) return null;
  return (
    <section className="faq-sec" aria-labelledby="faq-title">
      <h2 id="faq-title">{title ?? "Questions people ask"}</h2>
      <dl className="faq">
        {items.map((item) => (
          <div key={item.question} className="faq-item">
            <dt>{item.question}</dt>
            <dd>{richLine(item.answer)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Every section of a page's approved copy, in the content array's order,
 *  with tables, item lists and steps rendered by their kind. */
export function ContentSections({
  sections,
  except,
}: {
  sections: { id: string; title: string; body: string; items?: { title: string; body: string }[]; table?: Table; steps?: Step[] }[];
  except?: string[];
}) {
  return (
    <>
      {sections
        .filter((s) => !except?.includes(s.id))
        .map((section) => (
          // lead renders inline (richLine): Section wraps it in a <p>, so a
          // block RichText here would nest <p> inside <p> and break
          // hydration — the same inline pattern HomePage's sections use.
            <Section key={section.id} id={section.id} title={section.title} lead={<>{richLine(section.body)}</>}>
            {section.table ? <DataTable table={section.table} /> : null}
            {section.steps ? <StepsList steps={section.steps} /> : null}
            {section.items ? (
              <Points
                items={section.items.map((item) => ({ title: item.title, text: <RichText body={item.body} /> }))}
              />
            ) : null}
          </Section>
        ))}
    </>
  );
}

export function Figure({ image, className }: { image?: { src: string; alt: string; credit?: string; sourceUrl?: string }; className?: string }) {
  if (!image) return null;
  return (
    <figure className={className ?? "page-figure"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} loading="lazy" />
      {image.credit ? (
        <figcaption>
          {image.credit}
          {image.sourceUrl ? (
            <>
              {" · "}
              <a href={image.sourceUrl} rel="noopener noreferrer" target="_blank">
                source
              </a>
            </>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
