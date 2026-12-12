"use client";

import { useEffect, useState } from "react";

// The trust line under the pricing cards: this week's real tool-use count,
// read live from the site's own event log (/api/_site/stats). It renders only
// when the log holds a real, positive number — on a zero, an error or a
// missing count it renders nothing at all. No placeholder, no invented figure.
export default function WeeklyUseCount() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/_site/stats", { headers: { accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (!alive || !data || typeof data !== "object") return;
        const n = (data as { tool_sessions_7d?: unknown }).tool_sessions_7d;
        if (typeof n === "number" && Number.isFinite(n)) setCount(n);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (count === null || count <= 0) return null;
  const shown = count.toLocaleString("en-US");
  return (
    <p className="plan-note" data-weekly-use={count}>
      The site&apos;s tools ran {shown} {count === 1 ? "time" : "times"} here in the last 7 days — free, no sign-up.
    </p>
  );
}
