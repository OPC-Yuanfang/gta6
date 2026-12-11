"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { MISSIONS } from "@/lib/missions";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import {
  downloadProgressFile,
  importProgressFile,
  knownProgressIds,
  parseTickIds,
  progressFileJson,
  tickedStatus,
  useSharedProgress,
} from "@/lib/progress-file";

// The missions index ledger: the story list as a working tracker. Rows follow
// the content table (live walkthroughs tickable, later missions marked
// unconfirmed), grouped by chapter with a per-chapter count, all backed by the
// one shared progress file the map and the checklists use.

export default function MissionsLedger({ strings }: { strings: UiStrings }) {
  const t = strings;
  const { ticks, addIds, toggle, replaceAll, clear } = useSharedProgress();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [rawInput, setRawInput] = useState("");
  const knownIds = useMemo(() => knownProgressIds(), []);

  const liveMissions = MISSIONS.filter((m) => m.status === "live");
  const doneMissions = liveMissions.filter((m) => ticks.has(m.id)).length;
  const count = ticks.size;

  const chapters = useMemo(() => {
    const names: string[] = [];
    for (const mission of MISSIONS) if (!names.includes(mission.chapter)) names.push(mission.chapter);
    return names.map((name) => {
      const rows = MISSIONS.filter((m) => m.chapter === name);
      const live = rows.filter((m) => m.status === "live");
      return {
        name,
        rows,
        done: live.filter((m) => ticks.has(m.id)).length,
        total: live.length,
      };
    });
  }, [ticks]);

  const json = useMemo(
    () => progressFileJson([...ticks], { error: error ?? undefined }),
    [ticks, error],
  );
  const state = error ? "error" : count > 0 ? "result" : "idle";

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
    downloadProgressFile(progressFileJson([...ticks]));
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

  return (
    <section
      className="mission-tracker ledger"
      data-capability="progress-tracker"
      data-operation="tool-spec"
      data-state={state}
      aria-label={t.trackerTitle}
    >
      <div className="tracker-head">
        <p className="odo" role="status">
          {formatMessage(t.stepDone, { done: doneMissions, total: liveMissions.length })}
          {count > doneMissions ? ` · ${tickedStatus(count)}` : ""}
        </p>
      </div>

      <ol className="ledger-list">
        {chapters.map((chapter) => (
          <li key={chapter.name} className="ledger-chapter">
            <div className="ledger-chapter-head">
              <h3>{chapter.name}</h3>
              <span className="ledger-chapter-count">
                {formatMessage(t.stepDone, { done: chapter.done, total: chapter.total })}
              </span>
            </div>
            <ul>
              {chapter.rows.map((mission) => {
                const live = mission.status === "live";
                const done = live && ticks.has(mission.id);
                return (
                  <li key={mission.id} className={done ? "ledger-row is-done" : live ? "ledger-row" : "ledger-row is-unconfirmed"}>
                    {live ? (
                      <label className="ledger-tick">
                        <input type="checkbox" checked={done} onChange={() => toggle(mission.id)} />
                        <span className="ledger-name">{mission.name}</span>
                      </label>
                    ) : (
                      <span className="ledger-name">{mission.name}</span>
                    )}
                    {mission.href ? (
                      <Link className="ledger-link" href={mission.href}>
                        {t.ledgerWalkthroughLink}
                      </Link>
                    ) : (
                      <span className="ledger-note">{t.ledgerUnconfirmed}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>

      <form
        className="tick-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="rail-label" htmlFor="ticked-items-ledger">
          {t.tickedItemsLabel}
        </label>
        <div className="tick-row">
          <input
            id="ticked-items-ledger"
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
    </section>
  );
}
