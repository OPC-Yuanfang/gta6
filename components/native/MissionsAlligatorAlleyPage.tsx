import WalkthroughPage, { type MissionSpec } from "./WalkthroughPage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { buildMarkers } from "@/lib/markers";

// Alligator Alley walkthrough: the tracker sits inside the checklist section,
// right under the steps that describe how to use it. Checklist ids are real
// map-item ids, so a tick here is a tick on the map.

const nameOf = (id: string) => buildMarkers().find((m) => m.id === id)?.name ?? id;

const mission: MissionSpec = {
  name: "Alligator Alley",
  objectives: [
    { id: "collectible-card-3", label: `${nameOf("collectible-card-3")} — side target` },
    { id: "stunt-3", label: `${nameOf("stunt-3")} — side target` },
    { id: "vehicle-3", label: `${nameOf("vehicle-3")} — side target` },
    { id: "robbery-3", label: `${nameOf("robbery-3")} — side target` },
  ],
};

export default function MissionsAlligatorAlleyPage({ content, config, route }: NativeRouteProps) {
  return <WalkthroughPage content={content} config={config} route={route} strings={uiStringsFor("en")} mission={mission} toolAfter="checklist" />;
}
