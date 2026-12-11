// The story missions the site tracks, in play order. The ledger on /missions/,
// the walkthrough pages and the shared progress file all use these ids, so a
// mission ticked in the ledger is the same tick everywhere on the site.
// Chapters follow the guide sites' story splits; a walkthrough exists only for
// the missions marked "live" — the rest wait for confirmed guides.

export type MissionEntry = {
  id: string;
  name: string;
  chapter: string;
  href?: string;
  status: "live" | "unconfirmed";
};

export const MISSIONS: MissionEntry[] = [
  {
    id: "mission-landing-bad",
    name: "Landing Bad",
    chapter: "Early story",
    href: "/missions/landing-bad/",
    status: "live",
  },
  {
    id: "mission-cash-and-carry",
    name: "Cash and Carry",
    chapter: "Early story",
    href: "/missions/cash-and-carry/",
    status: "live",
  },
  {
    id: "mission-alligator-alley",
    name: "Alligator Alley",
    chapter: "Early story",
    href: "/missions/alligator-alley/",
    status: "live",
  },
  {
    id: "mission-later-story",
    name: "Later story missions",
    chapter: "Mid story",
    status: "unconfirmed",
  },
];

export const LIVE_MISSION_IDS = MISSIONS.filter((m) => m.status === "live").map((m) => m.id);
