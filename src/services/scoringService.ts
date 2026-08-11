/*
  The single entry point the UI calls to score a household. Nothing in
  src/pages or src/components should import a model or docs/model_cards
  directly, everything goes through here, so there is exactly one place
  that assembles a ScoredHousehold and one place to change if that shape
  ever needs to grow.
*/
import type { Household } from "@/data/types/household";
import type { ScoredHousehold } from "@/data/types/scoring";
import type { TimelineEvent } from "@/data/types/timeline";
import { explainAssetMovement, explainEngagementPriority, explainPlanningOpportunity } from "@/services/explanationService";
import { computeOverallPriority } from "@/services/prioritizationService";

export function scoreHousehold(household: Household, timeline: TimelineEvent[]): ScoredHousehold {
  const assetMovement = explainAssetMovement(household, timeline);
  const engagementPriority = explainEngagementPriority(household, timeline);
  const planningOpportunity = explainPlanningOpportunity(household, timeline);

  const priority = computeOverallPriority(household, timeline, {
    assetMovement: assetMovement.score,
    engagementPriority: engagementPriority.score,
    planningOpportunity: planningOpportunity.score,
  });

  return {
    household_id: household.household_id,
    generated_at: new Date().toISOString(),
    asset_movement: assetMovement.score,
    engagement_priority: engagementPriority.score,
    planning_opportunity: planningOpportunity.score,
    explanations: {
      asset_movement: assetMovement.explanation,
      engagement_priority: engagementPriority.explanation,
      planning_opportunity: planningOpportunity.explanation,
    },
    overall_priority_score: priority.overallScore,
    overall_priority_category: priority.category,
    active_triggers: priority.triggers,
    priority_summary: priority.summary,
  };
}

export function scoreHouseholds(households: Household[], timelineByHouseholdId: Map<string, TimelineEvent[]>): ScoredHousehold[] {
  return households.map((household) => scoreHousehold(household, timelineByHouseholdId.get(household.household_id) ?? []));
}
