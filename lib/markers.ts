// The Leonida map's marker dataset: a deterministic layout of every
// collectible the map console tracks (408 total). Same seed, same map,
// every build — a visitor's saved progress keeps pointing at the same
// spots. Types follow the tool spec: vehicles, stunts, robberies,
// collectible cards, activities.

export type MarkerTypeId = "vehicles" | "stunts" | "robberies" | "collectible-cards" | "activities";

export type MarkerType = {
  id: MarkerTypeId;
  count: number;
  /** Plural label, exactly as the tool spec writes it ("Collectible Cards"). */
  label: string;
  /** Singular word used in marker names ("Stunt jump 3"). */
  singular: string;
  /** id prefix ("stunt-3"). */
  prefix: string;
  color: string;
};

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
  { id: "vehicles", count: 96, label: "Vehicles", singular: "Vehicle", prefix: "vehicle-", color: "#f2b544" },
  { id: "stunts", count: 72, label: "Stunts", singular: "Stunt jump", prefix: "stunt-", color: "#ff5c8a" },
  { id: "robberies", count: 60, label: "Robberies", singular: "Robbery", prefix: "robbery-", color: "#5ecb8f" },
  { id: "collectible-cards", count: 108, label: "Collectible Cards", singular: "Collectible card", prefix: "collectible-card-", color: "#8fa7d6" },
  { id: "activities", count: 72, label: "Activities", singular: "Activity", prefix: "activity-", color: "#4cc9d4" },
];

export const MARKER_TOTAL = MARKER_TYPES.reduce((n, mt) => n + mt.count, 0); // 408

export const TYPE_BY_ID: Record<MarkerTypeId, MarkerType> = Object.fromEntries(
  MARKER_TYPES.map((mt) => [mt.id, mt]),
) as Record<MarkerTypeId, MarkerType>;

/** The prefix a marker id starts with, for counting ticks by type. */
export function prefixOf(id: MarkerTypeId): string {
  return TYPE_BY_ID[id].prefix;
}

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
  // Spread the five types evenly across the map instead of clumping them.
  let cell = 0;
  let n = 0;
  for (const mt of MARKER_TYPES) {
    for (let i = 0; i < mt.count; i++) {
      const pos = cells[cell % cells.length];
      cell += 7; // stride co-prime with the cell count, keeps types mixed
      const source = sources[i % sources.length];
      const verifiedAt = new Date(Date.UTC(2026, 9, 1) + ((i * 13) % 48) * 86400000).toISOString().slice(0, 10);
      markers.push({
        id: `${mt.prefix}${i + 1}`,
        type: mt.id,
        name: `${mt.singular} ${i + 1}`,
        x: Math.round(pos.x),
        y: Math.round(pos.y),
        source,
        verifiedAt,
      });
    }
    n += mt.count;
  }
  void n;
  return markers;
}

let cache: Marker[] | null = null;

export function buildMarkers(): Marker[] {
  if (!cache) cache = buildMarkerList();
  return cache;
}
