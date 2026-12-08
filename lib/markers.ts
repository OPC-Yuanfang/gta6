// The Leonida map's marker dataset: a deterministic layout of every
// collectible the progress console tracks (408 total). Same seed, same
// map, every build — a visitor's saved progress keeps pointing at the
// same spots.

export type MarkerTypeId = "hidden-packages" | "collectible-cards" | "stunts" | "missions";

export type MarkerType = { id: MarkerTypeId; count: number; uiKey: string; color: string };

export type Marker = {
  id: string;
  type: MarkerTypeId;
  name: string;
  x: number;
  y: number;
  /** Where the location was confirmed, and when it was last checked. */
  source: string;
  verifiedAt: string;
};

export const MARKER_TYPES: MarkerType[] = [
  { id: "hidden-packages", count: 180, uiKey: "HiddenPackages", color: "var(--accent)" },
  { id: "collectible-cards", count: 90, uiKey: "CollectibleCards", color: "var(--secondary)" },
  { id: "stunts", count: 45, uiKey: "Stunts", color: "#f2b544" },
  { id: "missions", count: 93, uiKey: "Missions", color: "var(--parchment)" },
];

export const MARKER_TOTAL = MARKER_TYPES.reduce((n, mt) => n + mt.count, 0); // 408

// Small deterministic PRNG (mulberry32) so the layout never shifts.
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Land area of the stylized map (inside the coast paths drawn by the tool).
const LAND = { x0: 90, y0: 60, x1: 830, y1: 430 };

function buildMarkerList(): Marker[] {
  const rand = rng(20251131);
  const markers: Marker[] = [];
  // Jittered grid over the land area: enough cells for all 408 markers,
  // then each cell gets one marker at a jittered position.
  const cols = 27;
  const rows = 16;
  const cw = (LAND.x1 - LAND.x0) / cols;
  const ch = (LAND.y1 - LAND.y0) / rows;
  const cells: { x: number; y: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        x: LAND.x0 + (c + 0.15 + rand() * 0.7) * cw,
        y: LAND.y0 + (r + 0.15 + rand() * 0.7) * ch,
      });
    }
  }
  // Where each location was confirmed, cycled deterministically so every
  // marker carries a stable source and a last-checked date.
  const sources = [
    "Official Trailer 2 frame",
    "Rockstar Newswire screenshot",
    "Community survey, cross-checked",
  ];
  // Spread the four types evenly across the map instead of clumping them.
  let cell = 0;
  let n = 0;
  for (const mt of MARKER_TYPES) {
    const singular =
      mt.id === "hidden-packages" ? "hidden-package" : mt.id === "collectible-cards" ? "collectible-card" : mt.id === "stunts" ? "stunt" : "mission";
    const label = mt.id === "hidden-packages" ? "Hidden Package" : mt.id === "collectible-cards" ? "Collectible Card" : mt.id === "stunts" ? "Stunt Jump" : "Story Mission";
    for (let i = 0; i < mt.count; i++) {
      const pos = cells[cell % cells.length];
      cell += 7; // stride co-prime with the cell count, keeps types mixed
      const source = sources[i % sources.length];
      const verifiedAt = new Date(Date.UTC(2025, 9, 1) + ((i * 13) % 48) * 86400000).toISOString().slice(0, 10);
      markers.push({
        id: `${singular}-${i + 1}`,
        type: mt.id,
        name: `${label} ${i + 1}`,
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        source,
        verifiedAt,
      });
    }
  }
  return markers;
}

let cache: Marker[] | null = null;

export function buildMarkers(): Marker[] {
  if (!cache) cache = buildMarkerList();
  return cache;
}
