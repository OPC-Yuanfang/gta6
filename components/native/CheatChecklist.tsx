"use client";

import { useEffect, useState } from "react";
import { richText } from "@/lib/markdown";

// The cheat checklist: the same no-sign-up row pattern as the home checklist
// (check-row button + pin-box, role="checkbox", localStorage), because the
// page copy promises ticking with a per-code status. Every body renders in
// full, exactly as the approved copy stores it; the chip beside the title is
// only the status word lifted out of the copy's own "Status: …" opener, so
// the checklist can be scanned without any copy word being moved or dropped.

type CheatItem = { title: string; body?: string };

const STORE_KEY = "g6:cheats:done";

const itemId = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** The status word from the body's own "Status: X." opener, or null. */
function statusLabel(body: string): string | null {
  const m = /^Status:\s*([^.]+)\./.exec(body);
  return m ? m[1].trim() : null;
}

function statusTone(label: string): "ok" | "warn" | "bad" {
  const s = label.toLowerCase();
  if (s.includes("ruled out")) return "bad";
  if (s.includes("unconfirmed")) return "warn";
  return "ok";
}

export default function CheatChecklist({ items }: { items: CheatItem[] }) {
  const [done, setDone] = useState<Record<string, boolean>>({});

  // Restore the ticks this browser saved.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
      const restored: Record<string, boolean> = {};
      for (const item of items) {
        if ((parsed as Record<string, unknown>)[itemId(item.title)] === true) {
          restored[itemId(item.title)] = true;
        }
      }
      setDone(restored);
    } catch {
      // localStorage unavailable (private mode): the checklist still works, unsaved.
    }
  }, [items]);

  const toggle = (id: string) => {
    setDone((prev) => {
      const next = { ...prev };
      if (next[id]) {
        delete next[id];
      } else {
        next[id] = true;
      }
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
      } catch {
        // ignore: unsaved ticks beat a broken click
      }
      return next;
    });
  };

  const doneCount = items.reduce((sum, item) => sum + (done[itemId(item.title)] ? 1 : 0), 0);

  return (
    <>
      <p className="cheat-progress" aria-live="polite">
        <strong data-cheat-count>{doneCount}</strong> of {items.length} tried; ticks save in this browser
      </p>
      <ul className="checklist cheat-list">
        {items.map((item) => {
          const id = itemId(item.title);
          const status = item.body ? statusLabel(item.body) : null;
          const tried = Boolean(done[id]);
          return (
            <li key={id} className="cheat-row gta-card" data-cheat-item={id} data-tried={tried ? "true" : "false"}>
              <button
                type="button"
                className="check-row cheat-row-toggle"
                role="checkbox"
                aria-checked={tried}
                data-check-item
                data-id={id}
                onClick={() => toggle(id)}
              >
                <span className="pin-box" aria-hidden="true" />
                <span className="check-row-name">{item.title}</span>
                {status ? (
                  <span className={`cheat-status cheat-status-${statusTone(status)}`}>{status}</span>
                ) : null}
              </button>
              {item.body ? <p className="cheat-row-body">{richText(item.body)}</p> : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
