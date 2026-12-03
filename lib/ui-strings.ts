// Words the site's own code writes for a visitor: tool labels, states,
// errors, aria-labels and the chrome's words. Pages call uiStringsFor(...)
// and pass the result down to client tools as plain-string props; a client
// component never imports lib/site-config.

export type UiStrings = {
  skipToContent: string;
  menuLabel: string;
  navSignIn: string;
  faqHeading: string;
  docUpdated: string;
  homeUpdated: string;
  pricing: { comingSoon: string; checkoutNote: string };
  home: { statusLine: string };
  map: {
    filterLabel: string;
    optionAll: string;
    optionCollectibles: string;
    optionMissions: string;
    optionActivities: string;
    countLine: string;
    hintLine: string;
    infoPrompt: string;
    legendTitle: string;
    legendCollectibles: string;
    legendMissions: string;
    legendActivities: string;
    kindCollectible: string;
    kindMission: string;
    kindActivity: string;
    verifiedLine: string;
    sourceLabel: string;
    markCollected: string;
    tickedLabel: string;
    close: string;
    zoomIn: string;
    zoomOut: string;
    resetView: string;
    findNext: string;
    findNextBusy: string;
    findNextBusyLabel: string;
    paneLabel: string;
    walkthroughLink: string;
  };
  tracker: {
    heading: string;
    countLine: string;
    groupCountLine: string;
    groupCollectibles: string;
    groupMissions: string;
    groupActivities: string;
    exportLabel: string;
    importLabel: string;
    chooseFileHint: string;
  exportDone: string;
    resetLabel: string;
    resetDone: string;
    importSuccess: string;
    importBadFile: string;
    importReadError: string;
    importSalvaged: string;
    savedNote: string;
    exampleLabel: string;
    exampleCredit: string;
    guideLabel: string;
  };
  contact: {
    name: string;
    email: string;
    message: string;
    send: string;
    sending: string;
    success: string;
    errorFill: string;
    errorServer: string;
    errorStorage: string;
    errorNetwork: string;
  };
};

const en: UiStrings = {
  skipToContent: "Skip to content",
  menuLabel: "Menu",
  navSignIn: "Sign in",
  faqHeading: "Common questions",
  docUpdated: "Last updated",
  homeUpdated: "Map and checklist data last updated",
  pricing: {
    comingSoon: "Checkout opens when payments are connected \u2014 nothing to buy today.",
    checkoutNote: "The prices above are Pro's real prices. Until checkout opens, the whole site stays free.",
  },
  home: {
    statusLine: "{count} sourced markers live, free to browse.",
  },
  map: {
    filterLabel: "Marker type",
    optionAll: "All markers",
    optionCollectibles: "Collectibles",
    optionMissions: "Missions",
    optionActivities: "Activities",
    countLine: "Showing {shown} of {total} markers",
    hintLine: "Drag to pan. Scroll, or use the buttons, to zoom.",
    infoPrompt: "Select a marker to read where it came from and when it was verified.",
    legendTitle: "Marker colours",
    legendCollectibles: "Collectibles",
    legendMissions: "Missions",
    legendActivities: "Activities",
    kindCollectible: "Collectible",
    kindMission: "Mission",
    kindActivity: "Activity",
    verifiedLine: "Verified {date}",
    sourceLabel: "Source",
    markCollected: "Mark collected",
    tickedLabel: "Ticked",
    close: "Close",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    resetView: "Reset view",
    findNext: "Find my next marker",
    findNextBusy: "Scanning Leonida for your next marker…",
    findNextBusyLabel: "Finding…",
    paneLabel: "Interactive Leonida map",
    walkthroughLink: "Step-by-step walkthrough",
  },
  tracker: {
    heading: "Checklist progress",
    countLine: "{done} / {total} ticked",
    groupCountLine: "{done} / {total}",
    groupCollectibles: "Collectibles",
    groupMissions: "Missions",
    groupActivities: "Activities",
    exportLabel: "Export progress (JSON)",
    importLabel: "Import progress",
    chooseFileHint: "Choose a progress file this site's export button wrote.",
    exportDone: "Export wrote gta6-progress.json — {done} of {total} ticked.",
    resetLabel: "Reset ticks",
    resetDone: "All ticks cleared.",
    importSuccess: "Imported {n} checked items.",
    importBadFile: "That file is not a Gta6 progress export. Export a JSON file here first, then import it.",
    importReadError: "Could not read that file as JSON. Import the JSON file this site's export button writes.",
    importSalvaged: "That file was damaged — {n} ticks recovered from it. Check the list below and fix anything off.",
    savedNote: "Ticks save in this browser automatically — nothing is uploaded.",
    exampleLabel: "Try an example progress file",
    exampleCredit: "Example progress file — written by the Gta6 map team, released under CC0, in this site's own export format (gta6-progress v1): mid-game progress with 6 of 14 markers ticked.",
    guideLabel: "Walkthrough",
  },
  contact: {
    name: "Your name",
    email: "Your email",
    message: "Your message",
    send: "Send message",
    sending: "Sending…",
    success: "Message sent — we reply by email.",
    errorFill: "Fill in your name, email and message.",
    errorServer: "The message could not be stored. Please try again.",
    errorStorage: "Your message was not stored — the site's inbox is not connected yet. Please try again later.",
    errorNetwork: "Could not reach the site — check your connection and try again.",
  },
};

const DICTIONARIES: Record<string, UiStrings> = { en };

export function uiStringsFor(language?: string): UiStrings {
  const base = (language ?? "en").split("-")[0];
  return DICTIONARIES[base] ?? en;
}

/** Replaces {token} placeholders in a ui-strings template. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

// "2026-11-29" -> "29 November 2026", from the ISO string alone so server and
// client render the same bytes.
export function formatLongDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}
