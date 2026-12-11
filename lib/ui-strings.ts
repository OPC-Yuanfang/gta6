// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  navMap: "Map",
  navMissions: "Missions",
  navGuides: "Guides",
  navCheatCodes: "Cheat codes",
  navCompletion: "100% completion",
  navPricing: "Pro",
  navContact: "Contact",
  headerGetPro: "Get Pro",
  headerMenuLabel: "Menu",
  footerTagline: "Every collectible, every mission, every stunt jump — ticked off one map.",
  footerSmall: "Gta6 is an unofficial fan checklist. Not affiliated with Rockstar Games.",
  footerNote: "GTA 6 is expected on consoles first; dates and features here track official announcements.",

  // Leonida map tool
  mapTitle: "Leonida progress map",
  mapHint: "Tick items on the map or in the checklists — your progress stays on this device and exports as a file.",
  legendLabel: "Show on the map",
  legendAll: "All types",
  legendVehicles: "Vehicles",
  legendStunts: "Stunts",
  legendRobberies: "Robberies",
  legendCollectibleCards: "Collectible Cards",
  legendActivities: "Activities",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  resetView: "Reset view",
  sourceLabel: "Source",
  verifiedLabel: "Last verified",
  tickMarker: "Tick this marker",
  untickMarker: "Untick this marker",
  openChecklist: "Open the checklist",
  shownLine: "{label} — {count} shown · {ticked} ticked",
  mapAttribution: "Leonida survey map — drawn from in-game geography; every marker names its source and verification date.",

  // Progress tracker (map ribbon, mission ledger, walkthrough checklists)
  trackerTitleName: "{mission} checklist",
  trackerTitle: "Mission checklist",
  trackerHint: "Tick each objective as you finish it. Your ticks stay on this device and export as a file.",
  tickedItemsLabel: "Tick or paste item ids",
  tickedItemsPlaceholder: "vehicle-12, stunt-3",
  tickItemsButton: "Tick items",
  tickedCountSingular: "1 item ticked",
  tickedCountPlural: "{count} items ticked",
  tickEmptyError: "Tick at least one item — type ids like vehicle-12 or stunt-3.",
  unknownId: "No item with that id on the map or in the checklists. Pick one from a checklist, e.g. vehicle-12.",
  doneLabel: "ticked",
  stepDone: "{done} of {total} ticked",
  stepComplete: "All objectives ticked — mission complete.",
  progressJsonLabel: "Progress file (JSON)",
  exportButton: "Export progress",
  exportMsg: "Progress exported as gta6-progress.json",
  importButton: "Import a progress file",
  importMsg: "Progress loaded from {name}.",
  invalidFile: "No ticks found in that file. Export a fresh one from any checklist on this site.",
  resetProgress: "Clear progress",
  resetMsg: "Progress cleared.",
  salvageTitle: "Damaged export?",
  salvageButton: "Salvage ticks",
  salvageMsg: "Recovered {count} tick{plural} from {name}.",
  salvageNone: "No ticks could be read from that file.",

  // Collectibles checklist
  listTypeLabel: "Collectible type",
  checklistTickHint: "Tick each one you've collected — {done} of {total} ticked.",
  checklistRowLink: "Map marker",
  tickAllShownButton: "Tick all shown",
  untickAllShownButton: "Untick all shown",

  // Mission ledger (missions index)
  ledgerChapterLabel: "Chapter",
  ledgerWalkthroughLink: "Read the walkthrough",
  ledgerUnconfirmed: "Walkthrough coming once the chapter is mapped",
  ledgerAllDone: "Every mission in this chapter is ticked.",

  // Contact form
  contactName: "Your name",
  contactEmail: "Email for the reply",
  contactMessage: "Message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactOk: "Message stored — we reply by email.",
  contactFail: "Could not store the message. Try again, or write to support@gta-6.online.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
