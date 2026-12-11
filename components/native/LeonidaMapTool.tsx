"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { buildMarkers, MARKER_TYPES, MARKER_TOTAL, type Marker, type MarkerTypeId } from "@/lib/markers";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { trackEvent } from "@/lib/analytics";

const STORE_KEY = "gta6-progress";

type Filter = MarkerTypeId | "all";
type ListType = Exclude<MarkerTypeId, "missions">;

const SHORT_CLASS: Record<MarkerTypeId, string> = {
  "hidden-packages": "pk",
  "collectible-cards": "tl",
  stunts: "cr",
  missions: "ms",
};

const VIEW = { w: 920, h: 500 };

function typeLabel(filter: Filter, t: UiStrings): string {
  if (filter === "all") return t.legendAll;
  if (filter === "hidden-packages") return t.legendHiddenPackages;
  if (filter === "collectible-cards") return t.legendCollectibleCards;
  if (filter === "stunts") return t.legendStuntJumps;
  return t.legendMissions;
}

function tickedJson(ticks: Set<string>) {
  const byType: Record<string, number> = {};
  for (const mt of MARKER_TYPES) {
    byType[mt.uiKey] = [...ticks].filter((id) => id.startsWith(typeSingular(mt.id))).length;
  }
  return JSON.stringify({ version: 1, checked: [...ticks].sort(), counts: { total: ticks.size, byType } }, null, 1);
}

function typeSingular(id: MarkerTypeId): string {
  return id === "hidden-packages" ? "hidden-package-" : id === "collectible-cards" ? "collectible-card-" : id === "stunts" ? "stunt-" : "mission-";
}

export default function LeonidaMapTool({ strings }: { strings: UiStrings }) {
  const t = strings;
  const markers = useMemo(() => buildMarkers(), []);
  const allIds = useMemo(() => new Set(markers.map((m) => m.id)), [markers]);

  const [ticks, setTicks] = useState<Set<string>>(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Marker | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tickId, setTickId] = useState("");
  const [listType, setListType] = useState<ListType>("hidden-packages");
  const [listTickId, setListTickId] = useState("");
  const [listStatus, setListStatus] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [centre, setCentre] = useState({ x: VIEW.w / 2, y: VIEW.h / 2 });
  const fileInput = useRef<HTMLInputElement>(null);
  const userTicked = useRef(false);
  const firstTickSent = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        const arr = Array.isArray(parsed) ? parsed : (parsed as { checked?: unknown })?.checked;
        if (Array.isArray(arr)) setTicks(new Set(arr.filter((x): x is string => typeof x === "string" && allIds.has(x))));
      }
    } catch {
      // a broken stored progress starts fresh
    }
    setLoaded(true);
  }, [allIds]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify([...ticks].sort()));
    } catch {
      // private mode: progress lives for the session only
    }
  }, [ticks, loaded]);

  // The first tick a visitor makes themselves counts as a result: fire it once
  // per page load, never for progress restored from storage or imported.
  useEffect(() => {
    if (!loaded || !userTicked.current || firstTickSent.current || ticks.size === 0) return;
    firstTickSent.current = true;
    trackEvent("tool:first-tick", { ticked: ticks.size });
  }, [ticks, loaded]);

  const visible = useMemo(
    () => (filter === "all" ? markers : markers.filter((m) => m.type === filter)),
    [markers, filter],
  );
  const listItems = useMemo(() => markers.filter((m) => m.type === listType), [markers, listType]);
  const listDone = listItems.filter((m) => ticks.has(m.id)).length;

  // The tool's result for its current input: the legend counts, how many of
  // the dataset's markers the filter shows, and the marker on screen with its
  // source and verification date. Read by QA as the tool's data-tool-output.
  const mapJson = useMemo(() => {
    const counts: Record<string, number> =
      filter === "all"
        ? Object.fromEntries(MARKER_TYPES.map((mt) => [mt.id, mt.count]))
        : { [filter]: visible.length };
    const marker = selected ?? visible[0];
    return JSON.stringify(
      {
        legend: { activeType: filter, counts },
        markers: { total: MARKER_TOTAL, visibleCount: visible.length },
        ...(marker
          ? {
              marker: {
                id: marker.id,
                type: marker.type,
                name: marker.name,
                source: marker.source,
                verifiedAt: marker.verifiedAt,
              },
            }
          : {}),
      },
      null,
      1,
    );
  }, [filter, visible, selected]);

  const listFirst = listItems[0] ?? null;
  const listJson = JSON.stringify(
    {
      items: { total: listItems.length, ...(listFirst ? { 0: { markerHref: `#marker-${listFirst.id}` } } : {}) },
      counts: { byType: { [listType]: String(listDone) } },
      checked: [...ticks].filter((tid) => listItems.some((m) => m.id === tid)).sort(),
    },
    null,
    1,
  );

  const listState = listStatus === t.unknownId ? "error" : "result";


  function toggle(m: Marker, source: "map" | "list") {
    setError(null);
    setTicks((prev) => {
      const next = new Set(prev);
      if (next.has(m.id)) {
        next.delete(m.id);
      } else {
        next.add(m.id);
        userTicked.current = true;
      }
      return next;
    });
    setStatus(formatMessage(t.marked, { id: m.id }));
    setSelected(m);
    if (source === "map") trackEvent("tool:marker-open", { marker: m.type });
  }

  function tickByText(raw: string) {
    const id = raw.trim().toLowerCase();
    if (!id) return;
    if (!allIds.has(id)) {
      setError(t.unknownId);
      setStatus(null);
      return;
    }
    setError(null);
    setTicks((prev) => new Set(prev).add(id));
    setStatus(formatMessage(t.marked, { id }));
  }

  function exportProgress() {
    const data = JSON.stringify(
      { version: 1, checked: [...ticks].sort(), counts: { total: ticks.size, byType: JSON.parse(tickedJson(ticks)).counts.byType } },
      null,
      2,
    );
    const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "gta6-progress.json";
    a.click();
    URL.revokeObjectURL(url);
    setError(null);
    setStatus(t.exportMsg);
    trackEvent("tool:export", { ticked: ticks.size, total: MARKER_TOTAL });
  }

  function importProgress(file: File) {
    void (async () => {
      try {
        const text = await file.text();
        const parsed: unknown = JSON.parse(text);
        const arr = Array.isArray(parsed)
          ? parsed
          : Array.isArray((parsed as { checked?: unknown })?.checked)
            ? ((parsed as { checked: unknown[] }).checked)
            : Array.isArray((parsed as { ticks?: unknown })?.ticks)
              ? ((parsed as { ticks: unknown[] }).ticks)
              : null;
        if (!arr) throw new Error("shape");
        const ids = arr.filter((x): x is string => typeof x === "string" && allIds.has(x));
        if (!ids.length) throw new Error("empty");
        setTicks(new Set(ids));
        setError(null);
        setStatus(formatMessage(t.importMsg, { name: file.name }));
      } catch {
        setStatus(null);
        setError(null);
        setNotice(t.invalidFile);
      }
    })();
  }

  function zoomBy(delta: number) {
    const z = Math.min(2.5, Math.max(1, zoom + delta));
    setZoom(z);
    if (z === 1) setCentre({ x: VIEW.w / 2, y: VIEW.h / 2 });
  }

  const halfW = VIEW.w / 2 / zoom;
  const halfH = VIEW.h / 2 / zoom;
  const viewBox = `${centre.x - halfW} ${centre.y - halfH} ${halfW * 2} ${halfH * 2}`;

  const [notice, setNotice] = useState<string | null>(null);
  const trackerState = error ? "error" : ticks.size > 0 || notice ? "result" : "idle";

  return (
    <div className="tool-stack">
      <div className="map-console" role="region" aria-label={t.mapTitle} data-instrument="leonida-progress-console">
        <aside className="rail">
          <label className="rail-label" htmlFor="collectible-type">
            {t.legendLabel}
          </label>
          <select
            id="collectible-type"
            className="rail-select"
            data-tool-input="collectible-type"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as Filter);
              setSelected(null);
            }}
          >
            <option value="all">{t.legendAll}</option>
            <option value="hidden-packages">{t.legendHiddenPackages}</option>
            <option value="collectible-cards">{t.legendCollectibleCards}</option>
            <option value="stunts">{t.legendStuntJumps}</option>
            <option value="missions">{t.legendMissions}</option>
          </select>
          <div className="legend-chips">
            {MARKER_TYPES.map((mt) => (
              <button
                key={mt.id}
                type="button"
                className="legend-chip"
                data-kind={mt.id}
                aria-pressed={filter === mt.id}
                onClick={() => {
                  setFilter(filter === mt.id ? "all" : mt.id);
                  setSelected(null);
                }}
              >
                <span className="dot" style={{ background: mt.color }} />
                {typeLabel(mt.id, t)}
                <span className="legend-count">{mt.count}</span>
              </button>
            ))}
          </div>

          <div
            className="progress-tracker"
            data-capability="progress-tracker"
            data-operation="tool-spec"
            data-state={trackerState}
          >
            <h3 className="rail-title">{t.trackerTitle}</h3>
            <div>
              <div className="odometer" role="status">
                <div className="odometer-label">{t.doneLabel}</div>
                <div className="odometer-value">
                  {ticks.size}
                  <span className="odometer-total"> / {MARKER_TOTAL}</span>
                </div>
              </div>
              {error && (
                <p className="status-strip error" role="alert">
                  {error}
                </p>
              )}
              {!error && notice && (
                <p className="status-strip" role="status">
                  {notice}
                </p>
              )}
              {!error && status && (
                <p className="status-strip" role="status">
                  {status}
                </p>
              )}
            </div>

                <details className="progress-json">
                  <summary>{t.progressJsonLabel}</summary>
                  <pre data-tool-output>{notice ? notice : tickedJson(ticks)}</pre>
                </details>
            <form
              className="tick-by-id"
              onSubmit={(e) => {
                e.preventDefault();
                tickByText(tickId);
              }}
            >
              <label className="rail-label" htmlFor="tracker-tick-item">
                {t.tickItemChooseLabel}
              </label>
              <div className="tick-row">
                <select
                  id="tracker-tick-item"
                  data-tool-input="tick-item"
                  className="rail-select"
                  value={tickId}
                  onChange={(e) => setTickId(e.target.value)}
                >
                  <option value="">{t.tickItemPrompt}</option>
                  {visible.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <button type="submit" className="button-primary" data-jtbd-action="tick-item">
                  {t.tickButton}
                </button>
              </div>
            </form>
        <div className="progress-io">
              <div className="capability-actions">
                <button type="button" className="button-secondary" onClick={exportProgress}>
                  {t.exportButton}
                </button>
                <label className="dropzone">
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".json,application/json,text/plain"
                    data-tool-input="progress-file"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) importProgress(f);
                    }}
                  />
                  <span className="dropzone-icon" aria-hidden="true">
                    ⇪
                  </span>
                  <span className="dropzone-text">{t.importButton}</span>
                </label>
              </div>
              <button
                type="button"
                className="quiet-link"
                onClick={() => {
                  setTicks(new Set());
                  setStatus(t.resetMsg);
                  setError(null);
                }}
              >
                {t.resetProgress}
              </button>
            </div>
            <p className="rail-hint">{t.mapHint}</p>
          </div>
        </aside>

        <div
          className="map-frame"
          data-capability="leonida-map"
          data-operation="tool-spec"
          data-state={visible.length > 0 ? "result" : "idle"}
        >
          <div>
            <div className="map-canvas">
              <svg viewBox={viewBox} className="leonida-svg" aria-hidden="false" role="img" aria-label={t.mapTitle}>
                <rect x="-500" y="-500" width={VIEW.w + 1000} height={VIEW.h + 1000} className="water" />
                <path className="coast" d="M90,60 C160,40 240,70 300,55 C380,38 470,60 560,50 C660,40 760,70 830,62 L830,430 C740,452 640,436 540,448 C430,460 320,440 220,452 C160,458 110,440 90,430 Z" />
                <path className="road" d="M60,250 L870,238" />
                <path className="road" d="M430,45 L418,470" />
                <path className="road" d="M80,120 C300,180 620,300 850,360" />
                <text x="470" y="330" className="sea-label">
                  GULF OF LEONIDA
                </text>
                {visible.map((m) => (
                  <g
                    key={m.id}
                    id={`marker-${m.id}`}
                    className={`mk ${SHORT_CLASS[m.type]}${selected?.id === m.id ? " sel" : ""}`}
                    onClick={() => toggle(m, "map")}
                  >
                    <circle cx={m.x} cy={m.y} r={selected?.id === m.id ? 11 : 8} />
                    <title>{`${m.name} — ${m.source} · ${m.verifiedAt}`}</title>
                  </g>
                ))}
              </svg>
              <div className="coords-pill">{t.coordsLabel} · Vice City · 25.76°N 80.19°W</div>
              <div className="map-tools">
                <button type="button" className="zoombtn" aria-label={t.zoomIn} onClick={() => zoomBy(0.5)}>
                  +
                </button>
                <button type="button" className="zoombtn" aria-label={t.zoomOut} onClick={() => zoomBy(-0.5)}>
                  −
                </button>
                <button
                  type="button"
                  className="zoombtn"
                  aria-label={t.resetView}
                  data-jtbd-action="reset-view"
                  onClick={() => {
                    setZoom(1);
                    setCentre({ x: VIEW.w / 2, y: VIEW.h / 2 });
                  }}
                >
                  {t.resetView}
                </button>
              </div>
            </div>
            <p className="attribution">{t.mapAttribution}</p>
            <details className="progress-json">
              <summary>{t.mapDataLabel}</summary>
              <pre data-tool-output>{mapJson}</pre>
            </details>
          </div>
        </div>
      </div>

      <section
        className="checklists"
        aria-label={t.listLabel}
        data-capability="collectible-lists"
        data-operation="tool-spec"
        data-state={listState}
      >
        <div className="lists-head">
          <h3 className="rail-title">{t.listLabel}</h3>
          <label className="rail-label" htmlFor="list-type">
            {t.listTypeLabel}
          </label>
          <select
            id="list-type"
            className="rail-select"
            data-tool-input="list-type"
            value={listType}
            onChange={(e) => {
              setListType(e.target.value as ListType);
              setListTickId("");
            }}
          >
            <option value="hidden-packages">{t.legendHiddenPackages}</option>
            <option value="collectible-cards">{t.legendCollectibleCards}</option>
            <option value="stunts">{t.legendStuntJumps}</option>
          </select>
        </div>
        <form
          className="tick-by-id"
          onSubmit={(e) => {
            e.preventDefault();
            const id = listTickId.trim().toLowerCase();
            if (!id) return;
            const m = markers.find((mk) => mk.id === id && mk.type === listType);
            if (!m) {
              setListStatus(t.unknownId);
              return;
            }
            setTicks((prev) => new Set(prev).add(m.id));
            setListStatus(formatMessage(t.marked, { id: m.id }));
          }}
        >
          <label className="rail-label" htmlFor="lists-tick-item">
            {t.tickItemChooseLabel}
          </label>
          <div className="tick-row">
            <select
              id="lists-tick-item"
              data-tool-input="tick-item"
              className="rail-select"
              value={listTickId}
              onChange={(e) => setListTickId(e.target.value)}
            >
              <option value="">{t.tickItemPrompt}</option>
              {listItems.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <button type="submit" className="button-secondary" data-jtbd-action="tick-item">
              {t.tickButton}
            </button>
          </div>
        </form>
        <details className="progress-json">
          <summary>{t.listDataLabel}</summary>
          <pre data-tool-output>{listJson}</pre>
        </details>
        <div>
          <ul className="checklist" role="list">
            {listItems.map((m) => {
              const done = ticks.has(m.id);
              return (
                <li key={m.id} className={done ? "done" : undefined}>
                  <label>
                    <input type="checkbox" checked={done} onChange={() => toggle(m, "list")} />
                    <span>{m.name}</span>
                  </label>
                  <a
                    href={`#marker-${m.id}`}
                    className="show-on-map"
                    onClick={(e) => {
                      e.preventDefault();
                      setSelected(m);
                      trackEvent("tool:marker-open", { marker: m.type });
                      document.getElementById("tool")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  >
                    {t.showOnMap}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="lists-foot">
            <span className="list-count">
              {formatMessage(t.stepDone, { done: listDone, total: listItems.length })}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}

export function LeonidaMapStrings({ children }: { children: ReactNode }) {
  void children;
  return null;
}
