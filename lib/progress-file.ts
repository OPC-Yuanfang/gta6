import { useCallback, useEffect, useRef, useState } from "react";
import { buildMarkers } from "@/lib/markers";
import { MISSIONS } from "@/lib/missions";
import { markToolUsed } from "@/lib/tool-analytics";
import { track } from "@/lib/shipsite-events";

// The one saved progress file. The map, the collectibles checklists and the
// mission ledger all read and write this key in the visitor's browser, so a
// tick anywhere ticks everywhere. The exported JSON carries `ticked` and
// `count`, and imports accept files from any page — including damaged ones,
// which are salvaged by scanning for known item ids.

export const PROGRESS_STORE_KEY = "gta6-progress";

let knownIdCache: string[] | null = null;

// The selling funnel's task_start (moment tool_start): once per page load, on
// the visitor's first new tick — a map marker, a checklist item, or ticks
// arriving from an imported file. The funnel kit (lib/shipsite-events) records
// it in-page, forwards it to the analytics the page loads and the site's own
// event record, and stamps it with the page load's attempt id.
let funnelStartSent = false;
function noteFunnelStart() {
  if (funnelStartSent) return;
  funnelStartSent = true;
  track("task_start", { moment: "tool_start" });
}

/** Every item id the site can tick: map markers plus story missions. */
export function knownProgressIds(): string[] {
  if (!knownIdCache) {
    knownIdCache = [...buildMarkers().map((m) => m.id), ...MISSIONS.map((m) => m.id)];
  }
  return knownIdCache;
}

/** Split a pasted list ("vehicle-12, stunt-3") into clean, unique ids. */
export function parseTickIds(raw: string): string[] {
  const parts = raw
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(parts)];
}

/** The human count line, singular handled: "1 item ticked" / "3 items ticked". */
export function tickedStatus(count: number): string {
  return count === 1 ? "1 item ticked" : `${count} items ticked`;
}

/** The progress record: valid JSON with `ticked` and `count`, plus the human
 *  status line (or an error) so the same text serves the visitor and the file. */
export function progressFileJson(ticked: string[], opts: { mission?: string; error?: string } = {}): string {
  const obj: Record<string, unknown> = { version: 1 };
  if (opts.mission) obj.mission = opts.mission;
  obj.ticked = [...ticked].sort();
  obj.count = ticked.length;
  obj.status = tickedStatus(ticked.length);
  if (opts.error) obj.error = opts.error;
  return JSON.stringify(obj, null, 1);
}

function idArrayFrom(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((x): x is string => typeof x === "string");
  if (value && typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => Boolean(v))
      .map(([k]) => k);
  }
  return [];
}

/** Salvage: pull every known item id mentioned anywhere in the text — this is
 *  what recovers ticks out of a damaged or foreign progress file. */
export function salvageIds(text: string, knownIds: string[]): string[] {
  const lower = text.toLowerCase();
  return knownIds.filter((id) => lower.includes(id));
}

function idsFromRaw(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === "string");
    const obj = parsed as { ticked?: unknown; checked?: unknown; ticks?: unknown };
    for (const key of ["ticked", "checked", "ticks"] as const) {
      const ids = idArrayFrom(obj[key]);
      if (ids.length) return ids;
    }
  } catch {
    // fall through to salvage
  }
  return salvageIds(raw, knownProgressIds());
}

export function downloadProgressFile(json: string, filename = "gta6-progress.json") {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Read a chosen file into ticked ids. Understands our export shape, plain
 *  arrays, checked-maps, and salvages known ids out of anything else. */
export async function importProgressFile(file: File, knownIds: string[]): Promise<string[]> {
  const text = await file.text();
  let ids: string[] = [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (Array.isArray(parsed)) {
      ids = parsed.filter((x): x is string => typeof x === "string");
    } else {
      const obj = parsed as { ticked?: unknown; checked?: unknown; ticks?: unknown };
      ids = idArrayFrom(obj.ticked).length
        ? idArrayFrom(obj.ticked)
        : idArrayFrom(obj.checked).length
          ? idArrayFrom(obj.checked)
          : idArrayFrom(obj.ticks);
    }
  } catch {
    ids = [];
  }
  if (!ids.length) ids = salvageIds(text, knownIds);
  const known = new Set(knownIds);
  const valid = [...new Set(ids.map((s) => s.trim().toLowerCase()))].filter((id) => known.has(id));
  if (!valid.length) throw new Error("no-ticks-found");
  return valid;
}

/** The shared progress store hook. Ticks held here are not filtered by page:
 *  every page saves back everything it loaded, so a mission ticked on one page
 *  is never lost when the map saves its own view of the same file. */
export function useSharedProgress() {
  const [ticks, setTicks] = useState<Set<string>>(() => new Set());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PROGRESS_STORE_KEY);
      if (raw) setTicks(new Set(idsFromRaw(raw)));
    } catch {
      // a broken stored progress starts fresh
    }
    setLoaded(true);
  }, []);

  const lastSaved = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded) return;
    const signature = [...ticks].sort().join("\n");
    try {
      window.localStorage.setItem(PROGRESS_STORE_KEY, JSON.stringify({ version: 1, ticked: [...ticks].sort() }));
    } catch {
      // private mode: progress lives for the session only
    }
    // A save that follows an edit reports the funnel's task_complete; writing
    // the restored progress back on load is not an edit and reports nothing.
    if (lastSaved.current !== null && signature !== lastSaved.current) track("task_complete");
    lastSaved.current = signature;
  }, [ticks, loaded]);

  const addIds = useCallback((ids: string[]) => {
    // A tracked add is a real use of a tool: record the conversion step once
    // per session (markToolUsed dedupes).
    if (ids.length) markToolUsed("track");
    setTicks((prev) => {
      const next = new Set(prev);
      let added = false;
      for (const id of ids) {
        if (!next.has(id)) {
          next.add(id);
          added = true;
        }
      }
      if (added) noteFunnelStart();
      return next;
    });
  }, []);

  const toggle = useCallback((id: string) => {
    setTicks((prev) => {
      // A tick the visitor makes is a real use of a tool; restoring saved
      // progress never is, so this fires only when the tick is new.
      if (!prev.has(id)) {
        markToolUsed("tick");
        noteFunnelStart();
      }
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const replaceAll = useCallback((ids: string[]) => {
    setTicks((prev) => {
      if (ids.some((id) => !prev.has(id))) noteFunnelStart();
      return new Set(ids);
    });
  }, []);
  const clear = useCallback(() => setTicks(new Set()), []);

  return { ticks, loaded, addIds, toggle, replaceAll, clear };
}
