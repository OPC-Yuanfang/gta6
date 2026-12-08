import Link from "next/link";
import type { ReactNode } from "react";

/** Renders a copy body: paragraphs split on blank lines, markdown links
 *  [label](href) become anchors (internal ones routed through next/link,
 *  external ones plain <a> with rel). Nothing else is interpreted, so the
 *  frozen copy renders exactly as written. */
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

export function richParagraphs(body: string): ReactNode[] {
  return body
    .split(/\n\n+/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para, i) => <p key={i}>{richLine(para)}</p>);
}

export function richLine(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(LINK)) {
    const index = match.index ?? 0;
    if (index > last) out.push(text.slice(last, index));
    const [, label, href] = match;
    if (href.startsWith("http")) {
      out.push(
        <a key={key++} href={href} rel="noopener noreferrer" target="_blank">
          {label}
        </a>,
      );
    } else {
      out.push(
        <Link key={key++} href={href}>
          {label}
        </Link>,
      );
    }
    last = index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function RichText({ body, className }: { body: string; className?: string }) {
  return <div className={className}>{richParagraphs(body)}</div>;
}
