import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import PricingPage from "./PricingPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import MissionsIndexPage from "./MissionsIndexPage";
import MissionGuidePage from "./MissionGuidePage";
import CheatCodesPage from "./CheatCodesPage";
import CompletionGuidePage from "./CompletionGuidePage";
import BeginnersGuidePage from "./BeginnersGuidePage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.
// Repair 2026-11-29 (frozen done-criterion D18): the three mission starts on
// the checklist each need a step-by-step walkthrough page, so /missions/ and
// its three slug routes are registered here.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/missions/": MissionsIndexPage,
  "/missions/landing-bad/": MissionGuidePage,
  "/missions/cash-and-carry/": MissionGuidePage,
  "/missions/alligator-alley/": MissionGuidePage,
  "/cheat-codes/": CheatCodesPage,
  "/100-completion/": CompletionGuidePage,
  "/beginners-guide/": BeginnersGuidePage,
};
