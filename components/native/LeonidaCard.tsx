"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent as ReactChangeEvent, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ITEM_GROUPS, LEONIDA_ITEMS, MAP_VIEW, type LeonidaItem, type MarkerKind } from "@/lib/leonida-data";
import { fillTemplate, type UiStrings } from "@/lib/ui-strings";
import { toolEvent, trackEvent } from "@/lib/analytics";

// The Leonida map + checklist progress tracker, one bounded tool card.
// The map, its marker dataset, the filter and every tick live entirely in the
// visitor's browser; ticks persist in localStorage under g6:done and are
// exportable/importable as JSON. DOM hooks the acceptance samples drive:
//   select#collectible-type[data-map-filter]   marker-type filter
//   [data-marker][data-type]                   markers; filtered-out get [data-hidden]
//   [data-marker-info]                         popup; names source + "Verified <date>"
//   [data-check-item][aria-checked]            checklist rows (all start unchecked)
//   [data-progress-count]                      live completion count
//   "Export progress (JSON)"                   JSON download ≥ 30 bytes

const STORE_KEY = "g6:done";
const MIN_W = 240;
const MAX_W = 1500;
const ASPECT = MAP_VIEW.h / MAP_VIEW.w;

const PIN_PATH = "M0 10C-1.2 7.3-7.6 3.3-7.6-2.5a7.6 7.6 0 1 1 15.2 0C7.6 3.3 1.2 7.3 0 10Z";
const CHECK_PATH = "M-4.2 -3.6 L-1.3 -0.6 L4.6 -6.4";

type Filter = MarkerKind | "all";
type ViewBox = { x: number; y: number; w: number; h: number };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Keeps the view centred inside the drawn map no matter how it is panned/zoomed. */
function clampView(v: ViewBox): ViewBox {
  const w = clamp(v.w, MIN_W, MAX_W);
  const h = w * ASPECT;
  const cx = clamp(v.x + w / 2, MAP_VIEW.x + 60, MAP_VIEW.x + MAP_VIEW.w - 60);
  const cy = clamp(v.y + h / 2, MAP_VIEW.y + 50, MAP_VIEW.y + MAP_VIEW.h - 50);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

function zoomAround(v: ViewBox, px: number, py: number, factor: number): ViewBox {
  const w = clamp(v.w * factor, MIN_W, MAX_W);
  const h = w * ASPECT;
  const k = w / v.w;
  return clampView({ x: px - (px - v.x) * k, y: py - (py - v.y) * k, w, h });
}

/** Client coordinates → viewBox coordinates through a captured CTM. */
function pointIn(svg: SVGSVGElement | null, clientX: number, clientY: number, matrix: DOMMatrix): { x: number; y: number } {
  if (!svg) return { x: 0, y: 0 };
  const point = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
  return { x: point.x, y: point.y };
}

/**
 * Accepts the shapes this site's export writes and the common variants:
 * {progress: {id: bool}}, {done: {id: bool}}, or a flat {id: bool} map.
 * Anything else (including a mis-selected PDF) returns null → honest error.
 */
function extractProgressMap(data: unknown): Record<string, boolean> | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const record = data as Record<string, unknown>;
  const fromObject = (value: unknown): Record<string, boolean> | null => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const out: Record<string, boolean> = {};
    let any = false;
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (typeof entry === "boolean") {
        out[key] = entry;
        any = true;
      }
    }
    return any ? out : null;
  };
  return fromObject(record.progress) ?? fromObject(record.done) ?? fromObject(record);
}

export default function LeonidaCard({ strings }: { strings: UiStrings }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<ViewBox>({ ...MAP_VIEW });
  const [status, setStatus] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [dragging, setDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const dragRef = useRef<{ lastX: number; lastY: number; startX: number; startY: number; base: ViewBox; matrix: DOMMatrix; moved: number } | null>(null);
  const suppressClickRef = useRef(false);

  // Restore the ticks this browser saved.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
      const restored: Record<string, boolean> = {};
      for (const item of LEONIDA_ITEMS) {
        if ((parsed as Record<string, unknown>)[item.id] === true) restored[item.id] = true;
      }
      setDone(restored);
    } catch {
      // localStorage unavailable (private mode): the tool still works, unsaved.
    }
  }, []);

  // Persist every change.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(done));
    } catch {
      // ignore
    }
  }, [done]);

  // Wheel zoom needs a non-passive native listener (React wheel events are passive).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const point = pointIn(svg, event.clientX, event.clientY, matrix);
      const factor = event.deltaY > 0 ? 1.18 : 1 / 1.18;
      setView((current) => zoomAround(current, point.x, point.y, factor));
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  const total = LEONIDA_ITEMS.length;
  const visibleItems = LEONIDA_ITEMS.filter((item) => filter === "all" || item.kind === filter);
  const shown = visibleItems.length;
  const selectedItem = selectedId ? LEONIDA_ITEMS.find((item) => item.id === selectedId) ?? null : null;
  const doneCount = LEONIDA_ITEMS.reduce((sum, item) => sum + (done[item.id] ? 1 : 0), 0);

  const kindLabels: Record<MarkerKind, string> = {
    collectible: strings.map.kindCollectible,
    mission: strings.map.kindMission,
    activity: strings.map.kindActivity,
  };
  const groupTitles: Record<MarkerKind, string> = {
    collectible: strings.tracker.groupCollectibles,
    mission: strings.tracker.groupMissions,
    activity: strings.tracker.groupActivities,
  };

  function toggleItem(id: string) {
    setDone((current) => {
      const next = { ...current };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
    toolEvent("progress-tracker", "complete");
  }

  function onPointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    if ((event.target as Element).closest("[data-marker]")) return;
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    suppressClickRef.current = false;
    dragRef.current = {
      lastX: event.clientX,
      lastY: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      base: viewRef.current,
      matrix,
      moved: 0,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    drag.moved += Math.abs(event.clientX - drag.lastX) + Math.abs(event.clientY - drag.lastY);
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    if (drag.moved > 6) suppressClickRef.current = true;
    const start = pointIn(svgRef.current, drag.startX, drag.startY, drag.matrix);
    const now = pointIn(svgRef.current, event.clientX, event.clientY, drag.matrix);
    setView(clampView({ ...drag.base, x: drag.base.x + (start.x - now.x), y: drag.base.y + (start.y - now.y) }));
  }

  function onPointerUp(event: ReactPointerEvent<SVGSVGElement>) {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // already released
    }
    if (!suppressClickRef.current) setSelectedId(null); // a plain click on water closes the popup
  }

  function onMarkerKeyDown(event: ReactKeyboardEvent<SVGGElement>, id: string) {
    if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      setSelectedId(id);
      toolEvent("leonida-map", "complete");
    }
  }

  function onImportChange(event: ReactChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // choosing the same file again must still fire change
    if (!file) return;
    void file.text().then((text) => {
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        setStatus({ tone: "bad", text: strings.tracker.importReadError });
        return;
      }
      const map = extractProgressMap(data);
      if (!map) {
        setStatus({ tone: "bad", text: strings.tracker.importBadFile });
        return;
      }
      let known = false;
      let applied = 0;
      const next = { ...done };
      for (const item of LEONIDA_ITEMS) {
        if (item.id in map) known = true;
        if (map[item.id] === true) {
          if (!next[item.id]) applied += 1;
          next[item.id] = true;
        } else if (map[item.id] === false) {
          delete next[item.id];
        }
      }
      if (!known) {
        setStatus({ tone: "bad", text: strings.tracker.importBadFile });
        return;
      }
      setDone(next);
      toolEvent("progress-tracker", "complete");
      setStatus({ tone: "ok", text: fillTemplate(strings.tracker.importSuccess, { n: applied }) });
    });
  }

  function exportProgress() {
    trackEvent("export", { format: "json" });
    const payload = JSON.stringify({ tool: "gta6-progress", version: 1, progress: done }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "gta6-progress.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function resetProgress() {
    setDone({});
    setStatus({ tone: "ok", text: strings.tracker.resetDone });
  }

  return (
    <div className="tool-card gta-card" data-tool="leonida-card">
      <div className="map-side">
        <div className="map-toolbar">
          <label className="map-filter-label" htmlFor="collectible-type">
            {strings.map.filterLabel}
          </label>
          <div className="select-wrap">
            <select
              id="collectible-type"
              data-map-filter
              value={filter}
              onChange={(event) => {
                toolEvent("leonida-map", "start");
                setFilter(event.target.value as Filter);
              }}
            >
              <option value="all">{strings.map.optionAll}</option>
              <option value="collectible">{strings.map.optionCollectibles}</option>
              <option value="mission">{strings.map.optionMissions}</option>
              <option value="activity">{strings.map.optionActivities}</option>
            </select>
          </div>
          <p className="map-count" data-map-count>
            {fillTemplate(strings.map.countLine, { shown, total })}
          </p>
          <div className="map-zoom">
            <button
              type="button"
              onClick={() => setView((v) => zoomAround(v, v.x + v.w / 2, v.y + v.h / 2, 1 / 1.45))}
              aria-label={strings.map.zoomOut}
            >
              −
            </button>
            <button
              type="button"
              onClick={() => setView((v) => zoomAround(v, v.x + v.w / 2, v.y + v.h / 2, 1.45))}
              aria-label={strings.map.zoomIn}
            >
              +
            </button>
            <button
              type="button"
              className="map-reset"
              onClick={() => setView({ ...MAP_VIEW })}
              aria-label={strings.map.resetView}
            >
              {strings.map.resetView}
            </button>
          </div>
        </div>
        <p className="map-hint">{strings.map.hintLine}</p>
        <div className={dragging ? "map-pane is-dragging" : "map-pane"}>
          <svg
            ref={svgRef}
            viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
            aria-label={strings.map.paneLabel}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <rect className="map-water" x={-600} y={-600} width={2000} height={1700} />
            <path
              className="map-land"
              d="M150 64 L640 64 C690 90 708 150 692 202 C674 252 640 272 632 322 C624 362 600 402 560 430 L470 452 C420 470 340 474 300 462 C258 452 232 440 228 420 C198 400 168 380 148 350 C108 300 94 240 98 190 C102 130 120 80 150 64 Z"
            />
            <ellipse className="map-land" cx={268} cy={458} rx={16} ry={5} transform="rotate(-8 268 458)" />
            <ellipse className="map-land" cx={315} cy={468} rx={18} ry={5.5} transform="rotate(-4 315 468)" />
            <ellipse className="map-land" cx={372} cy={470} rx={20} ry={6} />
            <ellipse className="map-land" cx={430} cy={462} rx={16} ry={5} transform="rotate(6 430 462)" />
            <path className="map-region map-region-swamp" d="M370 280 L520 290 L540 360 L520 430 L440 440 L380 420 L360 340 Z" />
            <path className="map-region map-region-metro" d="M240 140 L360 150 L380 230 L300 240 L250 210 Z" />
            <path className="map-region map-region-park" d="M460 70 L620 76 L640 140 L560 168 L470 150 Z" />
            <path className="map-region map-region-ambrosia" d="M180 360 L300 370 L320 425 L250 435 L185 410 Z" />
            <path className="map-road" d="M300 64 C310 150 330 240 320 330 C316 380 300 420 270 450" />
            <path className="map-road" d="M228 420 C300 405 400 400 470 452" />
            <path className="map-road map-road-keys" d="M262 462 C330 476 400 476 444 460" />
            <text className="map-region-label" x={318} y={128}>Vice City</text>
            <text className="map-region-label" x={430} y={268}>Grassrivers</text>
            <text className="map-region-label" x={508} y={96}>Mount Kalaga</text>
            <text className="map-region-label" x={200} y={352}>Ambrosia</text>
            <text className="map-region-label" x={92} y={470}>Leonida Keys</text>
            <text className="map-region-label" x={98} y={232}>Port Gellhorn</text>
            {LEONIDA_ITEMS.map((item: LeonidaItem) => {
              const hidden = !(filter === "all" || item.kind === filter);
              const isDone = Boolean(done[item.id]);
              return (
                <g
                  key={item.id}
                  className="map-marker"
                  data-marker
                  data-type={item.kind}
                  data-hidden={hidden ? "" : undefined}
                  transform={`translate(${item.x} ${item.y})`}
                  role="button"
                  tabIndex={hidden ? -1 : 0}
                  aria-label={`${item.name} — ${kindLabels[item.kind]}${isDone ? `, ${strings.map.tickedLabel}` : ""}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (suppressClickRef.current) return;
                    setSelectedId(item.id);
                    toolEvent("leonida-map", "complete");
                  }}
                  onKeyDown={(event) => onMarkerKeyDown(event, item.id)}
                >
                  <circle className="marker-hit" r={16} />
                  <circle className="pin-focus" r={19} />
                  <path className={`pin pin-${item.kind}`} d={PIN_PATH} />
                  {isDone ? <path className="pin-check" d={CHECK_PATH} /> : <circle className="pin-hole" r={2.6} cy={-2.5} />}
                  {selectedId === item.id ? <circle className="pin-halo" r={18} /> : null}
                </g>
              );
            })}
          </svg>
          <div className="map-popup" data-marker-info aria-live="polite">
            {selectedItem ? (
              <>
                <div className="map-popup-top">
                  <strong>{selectedItem.name}</strong>
                  <button
                    type="button"
                    className="map-popup-close"
                    onClick={() => setSelectedId(null)}
                    aria-label={strings.map.close}
                  >
                    ×
                  </button>
                </div>
                <p className="map-popup-meta">
                  {kindLabels[selectedItem.kind]}, {selectedItem.region} — {selectedItem.category}
                </p>
                <p className="map-popup-verify">
                  <strong className="verify-word">{fillTemplate(strings.map.verifiedLine, { date: selectedItem.verified })}</strong>{" "}
                  — {strings.map.sourceLabel}: {selectedItem.source}
                </p>
                <button
                  type="button"
                  className="pin-toggle"
                  role="checkbox"
                  aria-checked={Boolean(done[selectedItem.id])}
                  onClick={() => toggleItem(selectedItem.id)}
                >
                  {done[selectedItem.id] ? strings.map.tickedLabel : strings.map.markCollected}
                </button>
              </>
            ) : (
              <>
                <p className="map-popup-prompt">{strings.map.infoPrompt}</p>
                <ul className="map-legend" aria-label={strings.map.legendTitle}>
                  <li>
                    <span className="dot dot-collectible" aria-hidden="true" />
                    {strings.map.legendCollectibles}
                  </li>
                  <li>
                    <span className="dot dot-mission" aria-hidden="true" />
                    {strings.map.legendMissions}
                  </li>
                  <li>
                    <span className="dot dot-activity" aria-hidden="true" />
                    {strings.map.legendActivities}
                  </li>
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
      <section className="tracker" aria-label={strings.tracker.heading}>
        <div className="tracker-head">
          <h3 className="tracker-title">{strings.tracker.heading}</h3>
          <p className="tracker-count" data-progress-count>
            {fillTemplate(strings.tracker.countLine, { done: doneCount, total })}
          </p>
          <div
            className="tracker-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={doneCount}
            aria-label={strings.tracker.heading}
          >
            <div className="tracker-bar-fill" style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }} />
          </div>
        </div>
        <div className="tracker-actions">
          <button type="button" className="button-secondary tracker-export" onClick={exportProgress}>
            {strings.tracker.exportLabel}
          </button>
          <label className="upload-zone tracker-import">
            <span className="upload-text">
              <strong>{strings.tracker.importLabel}</strong>
              <span className="upload-hint">{strings.tracker.chooseFileHint}</span>
            </span>
            <input id="imp" type="file" accept=".json,application/json" onChange={onImportChange} />
          </label>
          <button type="button" className="quiet-link tracker-reset" onClick={resetProgress}>
            {strings.tracker.resetLabel}
          </button>
        </div>
        {status ? (
          <p className={status.tone === "ok" ? "tracker-status is-ok" : "tracker-status is-bad"} role="status">
            {status.text}
          </p>
        ) : null}
        <div className="tracker-lists">
          {ITEM_GROUPS.map(({ kind }) => {
            const items = LEONIDA_ITEMS.filter((item) => item.kind === kind);
            const groupDone = items.reduce((sum, item) => sum + (done[item.id] ? 1 : 0), 0);
            return (
              <div className="tracker-group" key={kind}>
                <h4>
                  <span>{groupTitles[kind]}</span>
                  <span className="tracker-group-count">
                    {fillTemplate(strings.tracker.groupCountLine, { done: groupDone, total: items.length })}
                  </span>
                </h4>
                <ul className="checklist">
                  {items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="check-row"
                        role="checkbox"
                        aria-checked={Boolean(done[item.id])}
                        data-check-item
                        data-id={item.id}
                        onClick={() => toggleItem(item.id)}
                      >
                        <span className="pin-box" aria-hidden="true" />
                        <span className="check-row-name">{item.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="tracker-note">{strings.tracker.savedNote}</p>
      </section>
    </div>
  );
}
