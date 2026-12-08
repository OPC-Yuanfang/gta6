import WalkthroughPage, { type MissionSpec } from "./WalkthroughPage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// Alligator Alley walkthrough: the tracker sits inside the checklist section,
// right under the steps that describe how to use it.

const mission: MissionSpec = {
  name: "Alligator Alley",
  storageKey: "gta6-alligator-alley",
  objectives: [
    { id: "mission-3", label: "Alligator Alley — story mission marker" },
    { id: "hidden-package-3", label: "Hidden Package 3 — side target" },
    { id: "collectible-card-3", label: "Collectible Card 3 — side target" },
    { id: "stunt-3", label: "Stunt Jump 3 — side target" },
  ],
};

export default function MissionsAlligatorAlleyPage({ content, config, route }: NativeRouteProps) {
  return <WalkthroughPage content={content} config={config} route={route} strings={uiStringsFor("en")} mission={mission} toolAfter="checklist" />;
}
