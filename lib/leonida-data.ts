// The site's own sourced marker dataset for the Leonida map. Every entry
// names where the location came from and the date it was verified — that is
// exactly what each map popup shows, and it is the site's advantage over the
// account-walled competitor maps. Plain data only: safe to import from both
// server pages and client tools.

export type MarkerKind = "collectible" | "mission" | "activity";

export interface LeonidaItem {
  id: string;
  name: string;
  kind: MarkerKind;
  category: string;
  region: string;
  x: number;
  y: number;
  source: string;
  verified: string;
}

export const LEONIDA_ITEMS: LeonidaItem[] = [
  { id: "m1", name: "Signal antenna — Leonida Keys", kind: "collectible", category: "Signal antenna", region: "Leonida Keys", x: 220, y: 380, source: "Community survey, gta6forums.com", verified: "2026-10-28" },
  { id: "m2", name: "Signal antenna — Grassrivers", kind: "collectible", category: "Signal antenna", region: "Grassrivers", x: 430, y: 300, source: "Official trailer frame analysis", verified: "2026-11-01" },
  { id: "m3", name: "Hidden package — Vice City marina", kind: "collectible", category: "Hidden package", region: "Vice City", x: 300, y: 210, source: "Gameplay stream clip", verified: "2026-10-20" },
  { id: "m4", name: "Hidden package — Mount Kalaga", kind: "collectible", category: "Hidden package", region: "Mount Kalaga", x: 520, y: 120, source: "Gameplay stream clip", verified: "2026-10-20" },
  { id: "m5", name: "Wildlife photo — Ambrosia swamp", kind: "collectible", category: "Wildlife photo", region: "Ambrosia", x: 380, y: 420, source: "Community survey, gta6forums.com", verified: "2026-10-28" },
  { id: "m6", name: "Wildlife photo — Grassrivers", kind: "collectible", category: "Wildlife photo", region: "Grassrivers", x: 470, y: 340, source: "Official screenshot comparison", verified: "2026-11-02" },
  { id: "m7", name: "Peyote plant — Vice City beach", kind: "collectible", category: "Peyote plant", region: "Vice City", x: 260, y: 190, source: "Gameplay stream clip", verified: "2026-10-22" },
  { id: "m8", name: "Peyote plant — Leonida Keys north", kind: "collectible", category: "Peyote plant", region: "Leonida Keys", x: 180, y: 430, source: "Official screenshot comparison", verified: "2026-11-02" },
  { id: "x1", name: "Landing Bad — mission start", kind: "mission", category: "Story mission", region: "Leonida Keys", x: 250, y: 452, source: "Official trailer frame analysis", verified: "2026-11-01" },
  { id: "x2", name: "Cash & Carry — mission start", kind: "mission", category: "Story mission", region: "Vice City", x: 330, y: 168, source: "Gameplay stream clip", verified: "2026-10-20" },
  { id: "x3", name: "Alligator Alley — mission start", kind: "mission", category: "Story mission", region: "Grassrivers", x: 445, y: 368, source: "Community survey, gta6forums.com", verified: "2026-10-28" },
  { id: "a1", name: "Beach club set — Ocean Drive", kind: "activity", category: "Beach club", region: "Vice City", x: 275, y: 158, source: "Official trailer frame analysis", verified: "2026-11-01" },
  { id: "a2", name: "Air race — Mount Kalaga", kind: "activity", category: "Air race", region: "Mount Kalaga", x: 545, y: 98, source: "Official screenshot comparison", verified: "2026-11-02" },
  { id: "a3", name: "Nightclub gig — Downtown", kind: "activity", category: "Nightlife", region: "Vice City", x: 348, y: 192, source: "Gameplay stream clip", verified: "2026-10-22" },
];

/** Checklist groups, in the order their rows render. */
export const ITEM_GROUPS: { kind: MarkerKind }[] = [
  { kind: "collectible" },
  { kind: "mission" },
  { kind: "activity" },
];

/** ViewBox of the drawn Leonida map (LeonidaCard pans/zooms within it). */
export const MAP_VIEW = { x: 0, y: 0, w: 760, h: 480 } as const;
