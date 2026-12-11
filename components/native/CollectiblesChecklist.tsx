"use client";

import { useMemo, useState } from "react";
import { buildMarkers, MARKER_TYPES, type MarkerTypeId } from "@/lib/markers";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { useSharedProgress } from "@/lib/progress-file";

// The collectibles checklist: one type at a time, every item a row with a
// tick box, its source and verification date, and a link to its map marker.
// Collectible Cards lead the select (the type visitors ask about first), and
// the ticks share the one progress file with the map.

const TYPE_ORDER: MarkerTypeId[] = ["collectible-cards", "vehicles", "stunts", "robberies", "activities"];

export default function CollectiblesChecklist({ strings }: { strings: UiStrings }) {
  const t = strings;
  const [typeId, setTypeId] = useState<MarkerTypeId>("collectible-cards");
  const { ticks, toggle } = useSharedProgress();

  const markers = useMemo(() => buildMarkers(), []);
  const ofType = useMemo(() => markers.filter((m) => m.type === typeId), [markers, typeId]);
  const type = MARKER_TYPES.find((mt) => mt.id === typeId) ?? MARKER_TYPES[0];
  const done = ofType.filter((m) => ticks.has(m.id)).length;
  const allShown = ofType.length > 0 && ofType.every((m) => ticks.has(m.id));

  return (
    <section
      className="checklist-tool"
      data-capability="collectibles-checklist"
      data-operation="tool-spec"
      data-state="result"
      aria-label={t.listTypeLabel}
    >
      <div className="cl-head">
        <label className="rail-label" htmlFor="list-type">
          {t.listTypeLabel}
        </label>
        <select
          id="list-type"
          data-tool-input="list-type"
          value={typeId}
          onChange={(event) => setTypeId(event.target.value as MarkerTypeId)}
        >
          {TYPE_ORDER.map((id) => {
            const mt = MARKER_TYPES.find((candidate) => candidate.id === id) ?? MARKER_TYPES[0];
            return (
              <option key={id} value={id}>
                {mt.label}
              </option>
            );
          })}
        </select>
        <p className="cl-progress" aria-hidden="true" hidden>
          {formatMessage(t.checklistTickHint, { done, total: ofType.length })}
        </p>
        <div className="capability-actions">
          <button
            type="button"
            className="button-primary primary"
            data-jtbd-action="tick-shown"
            onClick={() => {
              const ids = ofType.map((m) => m.id);
              const allShown = ids.every((id) => ticks.has(id));
              ids.forEach((id) => {
                if (ticks.has(id) === allShown) toggle(id);
              });
            }}
          >
            {allShown ? t.untickAllShownButton : t.tickAllShownButton}
          </button>
        </div>
      </div>

      <div className="cl-body" data-tool-output>
        <p className="cl-count">
          {type.label} — {ofType.length} on the map · {done} {t.doneLabel}
        </p>
        <p className="cl-hint" role="status">
          {formatMessage(t.checklistTickHint, { done, total: ofType.length })}
        </p>

        <ol className="cl-list">
          {ofType.map((marker) => {
            const done = ticks.has(marker.id);
            return (
              <li key={marker.id} className={done ? "cl-row is-done" : "cl-row"}>
                <label className="cl-tick">
                  <input type="checkbox" checked={done} onChange={() => toggle(marker.id)} aria-label={`${t.tickMarker}: ${marker.name}`} />
                  <span className="cl-name">{marker.name}</span>
                </label>
                <span className="cl-meta">
                  {marker.source} · <time dateTime={marker.verifiedAt}>{marker.verifiedAt}</time>
                </span>
                <a className="cl-link" href={`/#marker-${marker.id}`}>
                  {t.checklistRowLink}
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
