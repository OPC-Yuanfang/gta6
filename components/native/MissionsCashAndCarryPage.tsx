import WalkthroughPage, { type MissionSpec } from "./WalkthroughPage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import { buildMarkers } from "@/lib/markers";

// Cash and Carry walkthrough: the tracker rides right after the collectibles
// section. Checklist ids are real map-item ids, so a tick here is a tick on
// the map.

const nameOf = (id: string) => buildMarkers().find((m) => m.id === id)?.name ?? id;

const mission: MissionSpec = {
  name: "Cash and Carry",
  objectives: [
    { id: "collectible-card-2", label: `${nameOf("collectible-card-2")} — side target` },
    { id: "stunt-2", label: `${nameOf("stunt-2")} — side target` },
    { id: "vehicle-2", label: `${nameOf("vehicle-2")} — side target` },
    { id: "robbery-2", label: `${nameOf("robbery-2")} — side target` },
  ],
};

export default function MissionsCashAndCarryPage({ content, config, route }: NativeRouteProps) {
  return <WalkthroughPage content={content} config={config} route={route} strings={uiStringsFor("en")} mission={mission} toolAfter="collectibles" />;
}
