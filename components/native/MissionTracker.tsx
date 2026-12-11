"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import {
  downloadProgressFile,
  importProgressFile,
  knownProgressIds,
  parseTickIds,
  progressFileJson,
  salvageIds,
  tickedStatus,
  useSharedProgress,
} from "@/lib/progress-file";

// A mission walkthrough's checklist. Objectives tick into the one shared
// progress file (the same store the map and every checklist use), the spec'd
// tick-by-id input accepts pasted ids, and the whole file exports, imports
// and salvages. The JSON output element carries the machine record; the
// odometer and status strip carry the human read.

export type Objective = { id: string; label: string };

export default function MissionTracker({
  strings,
  objectives,
  missionName,
}: {
  strings: UiStrings;
  objectives: Objective[];
  missionName: string;
}) {
  const t = strings;
  const { ticks, addIds, toggle, replaceAll, clear } = useSharedProgress();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rawInput, setRawInput] = useState("");
  const knownIds = useMemo(() => knownProgressIds(), []);
  const doneObjectives = objectives.filter((o) => ticks.has(o.id)).length;
  const count = ticks.size;

  const json = useMemo(
    () => progressFileJson([...ticks], { mission: missionName, error: error ?? undefined }),
    [ticks, error, missionName],
  );
  const state = error ? "error" : count > 0 ? "result" : "idle";

  const damagedSample = useMemo(() => {
    const ids = objectives
      .slice(0, 3)
      .map((o) => `"${o.id}"`)
      .join(",");
    return `{"version":1,"mission":"${missionName}","ticked":[${ids}],"count":3`;
  }, [objectives, missionName]);

  const submit = () => {
    const ids = parseTickIds(rawInput);
    if (!ids.length) {
      setError(t.tickEmptyError);
      setNotice(null);
      return;
    }
    if (ids.some((id) => !knownIds.includes(id))) {
      setError(t.unknownId);
      setNotice(null);
      return;
    }
    const total = ticks.size + ids.filter((id) => !ticks.has(id)).length;
    addIds(ids);
    setError(null);
    setNotice(tickedStatus(total));
    setRawInput("");
  };

  const exportProgress = () => {
    downloadProgressFile(progressFileJson([...ticks], { mission: missionName }));
    setNotice(t.exportMsg);
    setError(null);
  };

  const onImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const ids = await importProgressFile(file, knownIds);
      replaceAll(ids);
      setError(null);
      setNotice(formatMessage(t.importMsg, { name: file.name }));
    } catch {
      setError(t.invalidFile);
      setNotice(null);
    }
    event.target.value = "";
  };

  const salvage = () => {
    const recovered = salvageIds(damagedSample, knownIds).filter((id) => !ticks.has(id));
    if (!recovered.length) {
      setNotice(t.salvageNone);
      setError(null);
      return;
    }
    addIds(recovered);
    setError(null);
    setNotice(formatMessage(t.salvageMsg, { count: recovered.length, plural: recovered.length === 1 ? "" : "s", name: "the sample" }));
  };

  return (
    <section
      className="mission-tracker"
      data-capability="progress-tracker"
      data-operation="tool-spec"
      data-state={state}
      aria-label={t.trackerTitle}
    >
      <div className="tracker-head">
        <h2>{formatMessage(t.trackerTitleName, { mission: missionName })}</h2>
        <p className="tracker-hint">{t.trackerHint}</p>
        <p className="odo" role="status">
          {formatMessage(t.stepDone, { done: doneObjectives, total: objectives.length })}
          {count > doneObjectives ? ` · ${tickedStatus(count)}` : ""}
        </p>
      </div>

      <ul className="tracker-list">
        {objectives.map((o) => {
          const done = ticks.has(o.id);
          return (
            <li key={o.id} className={done ? "tracker-item is-done" : "tracker-item"}>
              <label>
                <input type="checkbox" checked={done} onChange={() => toggle(o.id)} />
                <span>{o.label}</span>
              </label>
            </li>
          );
        })}
      </ul>
      {doneObjectives === objectives.length ? <p className="tracker-complete">{t.stepComplete}</p> : null}

      <form
        className="tick-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="rail-label" htmlFor="ticked-items">
          {t.tickedItemsLabel}
        </label>
        <div className="tick-row">
          <input
            id="ticked-items"
            data-tool-input="ticked-items"
            name="ticked-items"
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={t.tickedItemsPlaceholder}
            value={rawInput}
            onChange={(event) => setRawInput(event.target.value)}
          />
          <div className="capability-actions">
            <button type="submit" className="button-primary primary" data-jtbd-action="tick-items">
              {t.tickItemsButton}
            </button>
          </div>
        </div>
        <p className="status-strip" role="status">
          {error ?? notice ?? ""}
        </p>
      </form>

      <div className="capability-actions io-row">
        <button type="button" className="button-secondary" onClick={exportProgress}>
          {t.exportButton}
        </button>
        <label className="dropzone io-drop">
          <span>{t.importButton}</span>
          <input type="file" accept=".json,.txt,application/json,text/plain" onChange={onImport} />
        </label>
        <button
          type="button"
          className="quiet-link"
          onClick={() => {
            clear();
            setError(null);
            setNotice(t.resetMsg);
          }}
        >
          {t.resetProgress}
        </button>
      </div>

      <details className="progress-json">
        <summary>{t.progressJsonLabel}</summary>
        <pre data-tool-output>{json}</pre>
      </details>

      <details className="salvage">
        <summary>{t.salvageTitle}</summary>
        <p className="salvage-sample">{damagedSample}</p>
        <button type="button" className="button-secondary" onClick={salvage}>
          {t.salvageButton}
        </button>
      </details>
    </section>
  );
}
