import WalkthroughPage, { type MissionSpec } from "./WalkthroughPage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// Cash and Carry walkthrough: the tracker rides right after the status table.

const mission: MissionSpec = {
  name: "Cash and Carry",
  storageKey: "gta6-cash-and-carry",
  objectives: [
    { id: "mission-2", label: "Cash and Carry — story mission marker" },
    { id: "hidden-package-2", label: "Hidden Package 2 — side target" },
    { id: "collectible-card-2", label: "Collectible Card 2 — side target" },
    { id: "stunt-2", label: "Stunt Jump 2 — side target" },
  ],
};

export default function MissionsCashAndCarryPage({ content, config, route }: NativeRouteProps) {
  return <WalkthroughPage content={content} config={config} route={route} strings={uiStringsFor("en")} mission={mission} toolAfter="status" />;
}
