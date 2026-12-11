import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import Page100CompletionPage from "./Page100CompletionPage";
import BeginnersGuidePage from "./BeginnersGuidePage";
import CheatCodesPage from "./CheatCodesPage";
import CollectiblesPage from "./CollectiblesPage";
import ContactPage from "./ContactPage";
import LegalPage from "./LegalPage";
import MissionsPage from "./MissionsPage";
import MissionsAlligatorAlleyPage from "./MissionsAlligatorAlleyPage";
import MissionsCashAndCarryPage from "./MissionsCashAndCarryPage";
import MissionsLandingBadPage from "./MissionsLandingBadPage";
import MoneyPage from "./MoneyPage";
import PricingPage from "./PricingPage";
import { PrivacyPage } from "./LegalPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/100-completion/": Page100CompletionPage,
  "/beginners-guide/": BeginnersGuidePage,
  "/cheat-codes/": CheatCodesPage,
  "/collectibles/": CollectiblesPage,
  "/contact/": ContactPage,
  "/cookies/": LegalPage,
  "/missions/": MissionsPage,
  "/missions/alligator-alley/": MissionsAlligatorAlleyPage,
  "/missions/cash-and-carry/": MissionsCashAndCarryPage,
  "/missions/landing-bad/": MissionsLandingBadPage,
  "/money/": MoneyPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": LegalPage,
  "/terms/": LegalPage,
};

