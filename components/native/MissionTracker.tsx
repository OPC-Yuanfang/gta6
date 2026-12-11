"use client";

import { useEffect, useMemo, useState } from "react";
import { MARKER_TOTAL, buildMarkers } from "@/lib/markers";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

// The mission-page checklist: the walkthrough's own objectives as tickable
// steps, a completion count, an export of the ticks as a JSON progress file,
// and an import that restores (or salvages ticks out of) an existing file.
// Tick-by-id also accepts any id from the full Leonida map, so a mission
// checklist and the site map share one progress language.

export type Objective = { id: string; label: string };

export default function MissionTracker({
  strings,
  objectives,
  storageKey,
  missionName,
}: {
  strings: UiStrings;
  objectives: Objective[];
  storageKey: string;
  missionName: string;
}) {
  const t = strings;
  const allMarkers = useMemo(() => buildMarkers(), []);
  const allIds = useMemo(() => new Set(allMarkers.map((m) => m.id)), [allMarkers]);
  const objectiveIds = useMemo(() => objectives.map((o) => o.id), [objectives]);

  const [ticks, setTicks] = useState<Set<string>>(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState(false);
  const [tickId, setTickId] = useState("");
  // A file the visitor chose but has not run yet: the one primary action
  // imports it on press, so the tool keeps a single main path.
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const arr: unknown = JSON.parse(raw);
        if (Array.isArray(arr)) setTicks(new Set(arr.filter((x): x is string => typeof x === "string" && allIds.has(x))));
      }
    } catch {
      // a broken stored progress starts fresh
    }
    setLoaded(true);
  }, [storageKey, allIds]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify([...ticks].sort()));
    } catch {
      // private mode: progress lives for the session only
    }
  }, [ticks, loaded]);

  const objDone = objectives.filter((o) => ticks.has(o.id)).length;
  const state = ticks.size > 0 || notice ? "result" : "idle";

  function progressJson(set: Set<string>) {
    return JSON.stringify(
      {
        version: 1,
        mission: missionName,
        checked: [...set].sort(),
        counts: { total: set.size, byType: { objectives: objectives.filter((o) => set.has(o.id)).length } },
      },
      null,
      1,
    );
  }

  function tickByText(raw: string) {
    const id = raw.trim().toLowerCase();
    if (!id) return;
    if (!allIds.has(id) && !objectiveIds.includes(id)) {
      setError(t.unknownId);
      setStatus(null);
      return;
    }
    setError(null);
    setTicks((prev) => new Set(prev).add(id));
    setStatus(formatMessage(t.marked, { id }));
  }

  function exportProgress() {
    const data = JSON.stringify(JSON.parse(progressJson(ticks)), null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storageKey}-progress.json`;
    a.click();
    URL.revokeObjectURL(url);
    setError(null);
    setStatus(t.exportMsg);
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
              : Array.isArray((parsed as { items?: unknown })?.items)
                ? ((parsed as { items: unknown[] }).items)
                : null;
        if (!arr) throw new Error("shape");
        const ids = arr.filter((x): x is string => typeof x === "string" && (allIds.has(x) || objectiveIds.includes(x)));
        if (!ids.length) throw new Error("empty");
        setTicks(new Set(ids));
        setError(null);
        setStatus(formatMessage(t.importMsg, { name: file.name }));
      } catch {
        // Salvage: the file is damaged or foreign — pick out any id we know.
        try {
          const text = await file.text();
          const found = [...allIds, ...objectiveIds].filter((id) => text.includes(`"${id}"`) || text.includes(`'${id}'`) || text.includes(id));
          if (found.length) {
            setTicks(new Set(found));
            setError(null);
            setStatus(formatMessage(t.salvageMsg, { count: found.length, plural: found.length === 1 ? "" : "s", name: file.name }));
            return;
          }
        } catch {
          // unreadable even as text
        }
        setStatus(null);
        setNotice(true);
        setError(t.invalidFile);
      }
    })();
  }

  return (
    <div
      className="mission-tracker map-console"
      role="region"
      aria-label={formatMessage(t.trackerTitle, {}) + " — " + missionName}
      data-capability="progress-tracker"
      data-state={state}
      data-operation="tool-spec"
    >
      <h3 className="rail-title">{t.trackerTitle}</h3>
      <p className="rail-hint">{t.trackerHint}</p>

      <div className="odometer" role="status">
        <div className="odometer-label">{t.doneLabel}</div>
        <div className="odometer-value">
          {objDone}
          <span className="odometer-total">
            {" "}
            / {objectives.length} · {formatMessage(t.stepDone, { done: ticks.size, total: MARKER_TOTAL })}
          </span>
        </div>
      </div>

      <details className="progress-json">
        <summary>{t.progressJsonLabel}</summary>
        <pre data-tool-output>{error ?? progressJson(ticks)}</pre>
      </details>
      <div>
        {error ? (
          <p className="status-strip error" role="alert">
            {error}
          </p>
        ) : (
          <>
            {status && (
              <p className="status-strip" role="status">
                {status}
              </p>
            )}
            {objDone === objectives.length && objectives.length > 0 && (
              <p className="status-strip" role="status">
                {t.stepComplete}
              </p>
            )}
          </>
        )}

        <ul className="checklist" role="list">
          {objectives.map((o) => {
            const done = ticks.has(o.id);
            return (
              <li key={o.id} className={done ? "done" : undefined}>
                <label>
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => {
                      setError(null);
                      setTicks((prev) => {
                        const next = new Set(prev);
                        if (next.has(o.id)) next.delete(o.id);
                        else next.add(o.id);
                        return next;
                      });
                    }}
                  />
                  <span>{o.label}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      <form
        className="tick-by-id"
        onSubmit={(e) => {
          e.preventDefault();
          tickByText(tickId);
        }}
      >
        <label className="rail-label" htmlFor="mission-tick-item">
          {t.tickItemLabel}
        </label>
        <div className="tick-row">
          <input
            id="mission-tick-item"
            type="text"
            data-tool-input="tick-item"
            className="text-input"
            placeholder={t.tickItemPlaceholder}
            value={tickId}
            onChange={(e) => setTickId(e.target.value)}
          />
          <button type="submit" className="button-primary" data-jtbd-action="tick-item">
            {t.tickButton}
          </button>
        </div>
      </form>

      <div className="capability-actions">
        <button type="button" className="button-secondary" onClick={exportProgress}>
          {t.exportButton}
        </button>
        <label className="dropzone">
          <input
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
    </div>
  );
}
