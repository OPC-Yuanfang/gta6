// A real example of exactly what the tracker's Import control takes: the same
// bytes the site's Export button writes ({ tool, version, progress }), mid-
// game — 6 of the 14 markers ticked (three collectibles, the Landing Bad
// mission start, two activities). Site-authored data in the site's own
// schema, released under CC0; the credit line next to the control says who
// wrote it, what licence it carries and what it holds.

export const TRACKER_EXAMPLE_JSON = JSON.stringify(
  {
    tool: "gta6-progress",
    version: 1,
    progress: { m1: true, m3: true, m7: true, x1: true, a2: true, a3: true },
  },
  null,
  2,
);
