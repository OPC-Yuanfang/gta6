import type { ReactNode } from "react";

// The approved copy marks links inline as [label](href). This renders exactly
// those links; everything else in the string stays literal text. Pure and
// synchronous, so it is safe in both server and client components.

export function richText(body: string): ReactNode {
  const nodes: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let key = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(body)) !== null) {
    if (match.index > last) nodes.push(body.slice(last, match.index));
    const label = match[1];
    const href = match[2];
    nodes.push(
      <a key={`link-${key++}`} href={href}>
        {label}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < body.length) nodes.push(body.slice(last));
  return nodes;
}
