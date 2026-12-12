"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { buildMarkers, MARKER_TYPES, MARKER_TOTAL, TYPE_BY_ID, type Marker, type MarkerTypeId } from "@/lib/markers";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { trackEvent } from "@/lib/analytics";
import {
  downloadProgressFile,
  importProgressFile,
  knownProgressIds,
  parseTickIds,
  progressFileJson,
  tickedStatus,
  useSharedProgress,
} from "@/lib/progress-file";

const VIEW = { w: 920, h: 500 };
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.5;

export default function LeonidaMapTool({
  strings,
  initialFilter,
}: {
  strings: UiStrings;
  initialFilter?: MarkerTypeId;
}) {
  const t = strings;
  const markers = useMemo(() => buildMarkers(), []);
  const { ticks, toggle, addIds, replaceAll, clear } = useSharedProgress();
  const [filter, setFilter] = useState<"all" | MarkerTypeId>(initialFilter ?? "all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [centre, setCentre] = useState({ x: VIEW.w / 2, y: VIEW.h / 2 });
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [rawInput, setRawInput] = useState("");
  const drag = useRef<{ px: number; py: number; cx: number; cy: number } | null>(null);
  const knownIds = useMemo(() => knownProgressIds(), []);

  const visible = useMemo(
    () => (filter === "all" ? markers : markers.filter((m) => m.type === filter)),
    [markers, filter],
  );

  // The popup opens on load and follows the filter.
  useEffect(() => {
    setSelectedId((cur) => (cur && visible.some((m) => m.id === cur) ? cur : visible[0]?.id ?? null));
  }, [visible]);

  // Falls back to the first visible marker so the popup (and its tick
  // action) is there from the server render, before any effect runs.
  const selected = useMemo(() => visible.find((m) => m.id === selectedId) ?? visible[0] ?? null, [visible, selectedId]);

  const halfW = VIEW.w / (2 * zoom);
  const halfH = VIEW.h / (2 * zoom);
  const cx = Math.min(Math.max(centre.x, halfW), VIEW.w - halfW);
  const cy = Math.min(Math.max(centre.y, halfH), VIEW.h - halfH);
  const viewBox = `${cx - halfW} ${cy - halfH} ${VIEW.w / zoom} ${VIEW.h / zoom}`;

  const zoomBy = (delta: number) => setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z + delta)));
  const resetView = () => {
    setZoom(MIN_ZOOM);
    setCentre({ x: VIEW.w / 2, y: VIEW.h / 2 });
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    drag.current = { px: e.clientX, py: e.clientY, cx, cy };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const scale = VIEW.w / zoom / (e.currentTarget.clientWidth || VIEW.w);
    setCentre({
      x: Math.min(Math.max(d.cx - (e.clientX - d.px) * scale, halfW), VIEW.w - halfW),
      y: Math.min(Math.max(d.cy - (e.clientY - d.py) * scale, halfH), VIEW.h - halfH),
    });
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const openMarker = (m: Marker) => {
    setSelectedId(m.id);
    trackEvent("tool:marker-open", { marker: m.type });
  };

  const typeLabel = filter === "all" ? t.legendAll : TYPE_BY_ID[filter].label;
  const tickedShown = visible.reduce((n, m) => n + (ticks.has(m.id) ? 1 : 0), 0);

  const submitTicks = () => {
    const ids = parseTickIds(rawInput);
    if (!ids.length) {
      setError(t.tickEmptyError);
      setStatus("");
      return;
    }
    const unknown = ids.find((id) => !knownIds.includes(id));
    if (unknown) {
      setError(t.unknownId);
      setStatus("");
      return;
    }
    const fresh = ids.filter((id) => !ticks.has(id)).length;
    addIds(ids);
    setError("");
    setStatus(tickedStatus(ticks.size + fresh));
    setRawInput("");
  };

  const exportProgress = () => {
    downloadProgressFile(progressFileJson([...ticks]));
    setStatus(t.exportMsg);
  };

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const ids = await importProgressFile(file, knownIds);
      replaceAll(ids);
      setError("");
      setStatus(formatMessage(t.importMsg, { name: file.name }));
    } catch {
      setError(t.invalidFile);
      setStatus("");
    }
  };

  const resetProgress = () => {
    clear();
    setError("");
    setStatus(t.resetMsg);
  };

  const progressJson = useMemo(
    () => progressFileJson([...ticks], { error: error || undefined }),
    [ticks, error],
  );

  // Anchors are passed as CSS custom properties so the stylesheet can dock
  // the popup below the canvas at narrow widths without fighting inline styles.
  const popupStyle = (m: Marker): CSSProperties => {
    const leftPct = ((m.x - (cx - halfW)) / (VIEW.w / zoom)) * 100;
    const topPct = ((m.y - (cy - halfH)) / (VIEW.h / zoom)) * 100;
    const flip = leftPct > 58;
    const below = topPct <= 55;
    return {
      "--pop-x": `${Math.min(94, Math.max(4, leftPct))}%`,
      "--pop-y": below
        ? `${Math.min(55, Math.max(8, topPct))}%`
        : `${Math.min(92, Math.max(45, topPct))}%`,
      "--pop-tf": flip
        ? below
          ? "translate(calc(-100% - 14px), 16px)"
          : "translate(calc(-100% - 14px), calc(-100% - 16px))"
        : below
          ? "translate(14px, 16px)"
          : "translate(14px, calc(-100% - 16px))",
    } as CSSProperties;
  };

  const ticked = selected ? ticks.has(selected.id) : false;

  return (
    <div className="map-console" data-capability="leonida-map" data-operation="tool-spec" data-state="result" role="region" aria-label={t.mapTitle}>
      <aside className="rail">
        <label className="rail-label" htmlFor="collectible-type">{t.legendLabel}</label>
        <select
          id="collectible-type"
          className="rail-select"
          data-tool-input="collectible-type"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value as "all" | MarkerTypeId);
            trackEvent("tool:filter", { filter: e.target.value });
          }}
        >
          <option value="all">{t.legendAll}</option>
          {MARKER_TYPES.map((mt) => (
            <option key={mt.id} value={mt.id}>{mt.label}</option>
          ))}
        </select>
        <ul className="legend-chips" aria-label={t.legendLabel}>
          {MARKER_TYPES.map((mt) => (
            <li key={mt.id} className="legend-plate">
              <span className="sw" style={{ background: mt.color }} aria-hidden="true" />
              <span className="legend-name">{mt.label}</span>
              <span className="legend-count">{mt.count}</span>
            </li>
          ))}
        </ul>
        <p className="rail-hint">{t.mapHint}</p>
        {/* Docked beside the canvas, not over it: the popup layer spans the
            whole stage, so an overlay strip here would sit under popups. */}
        <div className="map-tools">
          <button type="button" className="zoombtn" aria-label={t.zoomIn} onClick={() => zoomBy(0.25)}>+</button>
          <button type="button" className="zoombtn" aria-label={t.zoomOut} onClick={() => zoomBy(-0.25)}>−</button>
          <button type="button" className="zoombtn zoombtn-wide" onClick={resetView}>{t.resetView}</button>
        </div>
      </aside>

      <div className="map-frame" data-tool-output>
        <div className="map-stage">
        <div className="map-canvas">
          <svg
            className="leonida-svg"
            viewBox={viewBox}
            role="img"
            aria-label={t.mapTitle}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
          >
            <rect className="water" x="-200" y="-200" width={VIEW.w + 400} height={VIEW.h + 400} />
            <path
              className="coast"
              d="M60,72 C140,52 240,64 330,54 C420,46 520,62 620,52 C700,46 770,58 822,66 C836,110 812,150 828,196 C806,214 790,206 778,222 C792,246 814,242 830,262 C820,306 836,344 820,388 C806,424 760,432 700,440 C640,448 580,430 520,444 C450,456 380,436 300,446 C230,454 150,442 96,446 C74,448 62,436 60,72 Z"
            />
            <ellipse className="key-isle" cx="706" cy="470" rx="42" ry="9" />
            <ellipse className="key-isle" cx="798" cy="476" rx="56" ry="10" />
            <g className="city-blocks">
              <rect x="672" y="104" width="30" height="18" rx="2" />
              <rect x="710" y="96" width="24" height="14" rx="2" />
              <rect x="744" y="112" width="34" height="16" rx="2" />
              <rect x="700" y="132" width="26" height="14" rx="2" />
              <rect x="736" y="140" width="30" height="16" rx="2" />
              <rect x="776" y="126" width="22" height="12" rx="2" />
            </g>
            <path className="road" d="M80,150 C220,170 360,150 520,180 C660,205 760,180 818,196" />
            <path className="road" d="M180,80 C200,200 240,320 210,440" />
            <path className="road" d="M420,90 C430,220 460,340 500,440" />
            <path className="road road-thin" d="M600,110 C640,240 620,360 668,428" />
            <text className="map-label" x="700" y="86">Vice City</text>
            <text className="map-label" x="240" y="416">Grassrivers</text>
            <text className="map-label" x="724" y="496">Leonida Keys</text>
            {visible.map((m) => (
              <g
                key={m.id}
                id={`marker-${m.id}`}
                className={`mk${selectedId === m.id ? " sel" : ""}`}
                data-type={m.type}
                data-ticked={ticks.has(m.id)}
                onClick={() => openMarker(m)}
              >
                <circle cx={m.x} cy={m.y} r={selectedId === m.id ? 11 : 7.5} />
                <title>{`${m.name} — ${m.source} · ${m.verifiedAt}`}</title>
              </g>
            ))}
          </svg>
        </div>
          {selected ? (
            <div className="popup" style={popupStyle(selected)} data-marker-popup>
              <p className="popup-type">
                <span className="popup-type-chip" style={{ background: TYPE_BY_ID[selected.type].color }}>
                  {TYPE_BY_ID[selected.type].label}
                </span>
              </p>
              <p className="popup-name">{selected.name}</p>
              <dl className="popup-facts">
                <div><dt>{t.sourceLabel}</dt><dd>{selected.source}</dd></div>
                <div><dt>{t.verifiedLabel}</dt><dd><time dateTime={selected.verifiedAt}>{selected.verifiedAt}</time></dd></div>
              </dl>
              <button
                type="button"
                className={ticked ? "button-secondary popup-tick" : "button-tonal popup-tick"}
                aria-pressed={ticked}
                onClick={() => {
                  toggle(selected.id);
                  trackEvent("tool:tick", { marker: selected.type });
                }}
              >
                {ticked ? t.untickMarker : t.tickMarker}
              </button>
              <Link href="/collectibles/" className="quiet-link popup-link">{t.openChecklist}</Link>
            </div>
          ) : null}
        </div>
        <p className="map-count">{typeLabel} — {visible.length} on the map · {tickedShown} ticked</p>
        <p className="map-frame-cap">{t.mapAttribution}</p>
      </div>

      <div
        className="ribbon"
        data-capability="progress-tracker"
        data-operation="tool-spec"
        data-state={error ? "error" : ticks.size > 0 ? "result" : "idle"}
      >
        <div className="odometer ribbon-odo">
          <span className="lbl">{t.doneLabel}</span>
          <span className="val">
            {ticks.size}
            <span className="odometer-total"> / {MARKER_TOTAL}</span>
          </span>
          <p className="status-strip" role="status">{error || status}</p>
        </div>
        <form className="ribbon-form" noValidate onSubmit={(e) => { e.preventDefault(); submitTicks(); }}>
          <label className="rail-label" htmlFor="ticked-items">{t.tickedItemsLabel}</label>
          <div className="tick-row">
            <input
              id="ticked-items"
              className="text-input"
              data-tool-input="ticked-items"
              name="ticked-items"
              type="text"
              placeholder={t.tickedItemsPlaceholder}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            <div className="capability-actions">
              <button type="button" className="button-primary primary" data-jtbd-action="tick-items" onClick={submitTicks}>{t.tickItemsButton}</button>
            </div>
          </div>
          <div className="capability-actions io-row">
            <button type="button" className="button-secondary" onClick={exportProgress}>{t.exportButton}</button>
            <label className="dropzone io-drop">
              <input type="file" accept=".json,application/json,text/plain" onChange={onImport} />
              <span className="dropzone-text">{t.importButton}</span>
            </label>
            <button type="button" className="quiet-link" onClick={resetProgress}>{t.resetProgress}</button>
          </div>
        </form>
        <details className="progress-json">
          <summary>{t.progressJsonLabel}</summary>
          <pre data-tool-output>{progressJson}</pre>
        </details>
      </div>
    </div>
  );
}
