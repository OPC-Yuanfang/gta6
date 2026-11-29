// Mission walkthroughs: the step-by-step play behind every mission start the
// checklist carries (frozen done-criterion D18: 卡关时查任务攻略). The
// mission's identity — name, region, source, verification date — always
// resolves through LEONIDA_ITEMS, so a walkthrough page can never disagree
// with the checklist row or the map popup that links to it. Step text is
// authored once here and rendered on /missions/{slug}/.

import { LEONIDA_ITEMS, type LeonidaItem } from "./leonida-data";

export interface MissionStep {
  title: string;
  body: string;
}

export interface MissionGuide {
  /** The LEONIDA_ITEMS id of the mission start this guide plays. */
  id: string;
  slug: string;
  summary: string;
  before: string[];
  steps: MissionStep[];
  stuck: string[];
}

export const MISSION_GUIDES: MissionGuide[] = [
  {
    id: "x1",
    slug: "landing-bad",
    summary:
      "The earliest confirmed story-mission start in Leonida: a seaplane run into the Keys airstrip. Official trailer frames put the start marker on the apron beside the ramp, facing the water.",
    before: [
      "Save your game first. The Keys sit a long drive from the mainland, and a failed attempt means the trip again.",
      "Top up health and armor: the mission has combat legs once the handoff turns.",
      "Bring a fast car. Parking at the airstrip is open, and a quick exit matters when the mission goes loud.",
    ],
    steps: [
      {
        title: "Reach the airstrip",
        body: "Take the islands highway south to the Keys and follow it to the airstrip at the road's end. From the water side, the dock beside the ramp is the approach the trailer frames show. The start marker sits on the apron, not inside the hangar.",
      },
      {
        title: "Start the mission on foot",
        body: "Walk into the marker to open the cutscene. If the marker ignores your car, step out and walk in: the trigger wants you on foot.",
      },
      {
        title: "Play one objective marker at a time",
        body: "GTA missions chain their objectives. The next marker appears on the map only when the current one completes, so keep moving between markers instead of ranging ahead.",
      },
      {
        title: "Keep your exit parked facing out",
        body: "Legs that end in a chase or a fight go faster with the car you arrived in. Leave it pointed at the way you came in.",
      },
      {
        title: "Finish the exit leg",
        body: "The last objective is a return or an escape, not a suggestion. Wandering off before it completes fails the mission, so ride it out to the mission-complete screen.",
      },
      {
        title: "Tick the checklist row",
        body: "Back on the map, tick \u201cLanding Bad \u2014 mission start\u201d on the checklist. The tick saves in this browser, and the marker on the map turns checked with it.",
      },
    ],
    stuck: [
      "The marker won't trigger: leave the area for a few hundred meters, come back on foot, and walk in again.",
      "Failed mid-mission: take Retry on the failure screen. A checkpoint puts you back at the current objective, not at the start.",
      "Can't see the next objective: it may sit indoors or below deck. Open the full map and look for the marker behind geometry before driving off in the wrong direction.",
      "Outgunned on the fight legs: leave, gear up, and restart from the mission's start marker. The checklist tick only needs one completion.",
    ],
  },
  {
    id: "x2",
    slug: "cash-and-carry",
    summary:
      "A commercial-strip job in Vice City. The confirmed start marker sits in the city's retail blocks, and gameplay footage shows the run opening on foot before any driving.",
    before: [
      "Save first. A store job that goes wrong still costs the attempt.",
      "Full health and armor: the quiet opening doesn't stay quiet.",
      "Plan the exit before you walk in: know which side street your car sits on.",
    ],
    steps: [
      {
        title: "Get to the retail strip",
        body: "Cut in from the Ocean Drive side streets rather than the main strip: parking fills fast, and the first spot you find is the right one. The start marker sits on the strip's storefront row.",
      },
      {
        title: "Start on foot",
        body: "The marker opens the mission on foot. Staged vehicles come into play later, when the job turns loud.",
      },
      {
        title: "Work the objectives in order",
        body: "Indoor legs reward corners taken slowly and cover used early. The objective marker tells you where; the order it gives is the order that works.",
      },
      {
        title: "Stage your exit",
        body: "When the job turns loud, the fastest route out is the one you scouted on the way in. Head for your car by the side streets: the strip itself is where the attention goes.",
      },
      {
        title: "Finish the escape leg",
        body: "Lose the pursuit before the mission counts it done: break line of sight, make two turns, and the search falls behind you.",
      },
      {
        title: "Tick the checklist row",
        body: "Tick \u201cCash & Carry \u2014 mission start\u201d on the checklist when the complete screen shows. The tick saves in this browser.",
      },
    ],
    stuck: [
      "The marker won't trigger: it wants you on foot. Step out of the car and walk in.",
      "Failed at the alarm leg: retry from the checkpoint and take cover earlier on the way in. The failure point is usually one corner taken too fast.",
      "Can't lose the pursuit: break line of sight behind a block, then swap cars in a side street. A different car ends most chases.",
      "Under-geared for the loud half: leave, stock up, and restart the job from its marker.",
    ],
  },
  {
    id: "x3",
    slug: "alligator-alley",
    summary:
      "A wetlands run through the Grassrivers. The community confirmed the start marker where the causeway road meets the swamp, and the route runs on shallow-water tracks from there.",
    before: [
      "Save first. The swamp strands vehicles as readily as it hides them.",
      "Take a 4x4 or an airboat: street cars bog down at the first soft shoulder.",
      "Full health: between the water and the wildlife, the track bites.",
    ],
    steps: [
      {
        title: "Reach the causeway",
        body: "Come in from the Ambrosia side and ride the paved road east until it ends. The start marker sits where the pavement stops and the wetland track begins, not out in the swamp itself.",
      },
      {
        title: "Start the run",
        body: "Walk into the marker to open the mission, then keep to the marked track: the grass hides soft mud and deep pools, and the open marsh strands anything with wheels.",
      },
      {
        title: "Read the track, not the map",
        body: "The straight line to an objective marker is often the soft line. Where the track bends, the ground is firm: the bends are the route.",
      },
      {
        title: "Give the wildlife the right of way",
        body: "Alligators sun on the warm track edges and sit low in the shallows. At speed they hit like a dropped curb, so slow past them instead of swerving into the soft ground.",
      },
      {
        title: "Keep momentum through the soft stretches",
        body: "Where the track goes soft, hold a steady pace in a straight line. Stopping is what sinks vehicles; momentum and the firm bends carry you through.",
      },
      {
        title: "Tick the checklist row",
        body: "Tick \u201cAlligator Alley \u2014 mission start\u201d when the run completes. The tick saves in this browser.",
      },
    ],
    stuck: [
      "Bogged down: reverse straight back along the line you came in on. Powering forward digs the wheels in deeper.",
      "Can't find the start marker: it sits at the pavement's end on the causeway. Drive the road to where it stops before you strike out into the grass.",
      "Vehicle wrecked mid-run: take Retry at the failure screen rather than walking the swamp. The checkpoint restarts the leg.",
      "Lost at night: the track edges show in your headlights while the open marsh reads flat. Follow the firm bends, not the compass.",
    ],
  },
];

export function guideForItemId(id: string): MissionGuide | null {
  return MISSION_GUIDES.find((guide) => guide.id === id) ?? null;
}

export function missionItem(id: string): LeonidaItem {
  const item = LEONIDA_ITEMS.find((entry) => entry.id === id);
  if (!item) throw new Error(`mission_item_missing:${id}`);
  return item;
}

export function guideBySlug(slug: string): { guide: MissionGuide; item: LeonidaItem } | null {
  const guide = MISSION_GUIDES.find((entry) => entry.slug === slug);
  if (!guide) return null;
  return { guide, item: missionItem(guide.id) };
}

/** "Landing Bad — mission start" → "Landing Bad": the checklist name without
 *  its role suffix, the way the guides and page titles name the mission. */
export function missionName(item: LeonidaItem): string {
  return item.name.split(" \u2014 ")[0] ?? item.name;
}

export function guidePath(slug: string): string {
  return `/missions/${slug}/`;
}
