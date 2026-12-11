import WalkthroughPage, { type MissionSpec } from "./WalkthroughPage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { buildMarkers } from "@/lib/markers";

// Landing Bad walkthrough: the tracker rides right after the collectibles
// section. Checklist ids are real map-item ids, so a tick here is a tick on
// the map.

const nameOf = (id: string) => buildMarkers().find((m) => m.id === id)?.name ?? id;

const mission: MissionSpec = {
  name: "Landing Bad",
  objectives: [
    { id: "collectible-card-1", label: `${nameOf("collectible-card-1")} — side target` },
    { id: "stunt-1", label: `${nameOf("stunt-1")} — side target` },
    { id: "vehicle-1", label: `${nameOf("vehicle-1")} — side target` },
    { id: "robbery-1", label: `${nameOf("robbery-1")} — side target` },
  ],
};

export default function MissionsLandingBadPage({ content, config, route }: NativeRouteProps) {
  return <WalkthroughPage content={content} config={config} route={route} strings={uiStringsFor("en")} mission={mission} toolAfter="collectibles" />;
}
