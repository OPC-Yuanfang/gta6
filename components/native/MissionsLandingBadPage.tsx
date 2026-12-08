import WalkthroughPage, { type MissionSpec } from "./WalkthroughPage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// Landing Bad walkthrough: the tracker rides right after the status table.

const mission: MissionSpec = {
  name: "Landing Bad",
  storageKey: "gta6-landing-bad",
  objectives: [
    { id: "mission-1", label: "Landing Bad — story mission marker" },
    { id: "hidden-package-1", label: "Hidden Package 1 — side target" },
    { id: "collectible-card-1", label: "Collectible Card 1 — side target" },
    { id: "stunt-1", label: "Stunt Jump 1 — side target" },
  ],
};

export default function MissionsLandingBadPage({ content, config, route }: NativeRouteProps) {
  return <WalkthroughPage content={content} config={config} route={route} strings={uiStringsFor("en")} mission={mission} toolAfter="status" />;
}
