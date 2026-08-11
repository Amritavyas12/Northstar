/*
  Blends the three independent model scores into one overall priority
  number, then layers on a small set of transparent, bounded business
  triggers. A trigger never hides inside the blend, every one that fires
  is returned as a labeled PriorityTrigger with its own point value, so an
  advisor or a model risk reviewer can see exactly why the number moved
  beyond the plain weighted average.

  Two triggers approximate a concept the current schema cannot represent
  exactly. There is no explicit account status or RMD due date field, so
  account closure and RMD due within six months are detected from
  transaction size and from the absence of a recent RMD withdrawal,
  documented here and in docs/model_cards so the approximation is visible
  rather than assumed.
*/
import type { Household } from "@/data/types/household";
import type { ModelScore, PriorityTrigger, ScoreCategory } from "@/data/types/scoring";
import type { TimelineEvent } from "@/data/types/timeline";
import { roundTo } from "@/lib/formatters";
import { daysBeforeReference } from "@/models/shared/referenceDate";

export const PRIORITY_WEIGHTS = {
  assetMovement: 0.4,
  engagementPriority: 0.35,
  planningOpportunity: 0.25,
} as const;

interface TriggerDefinition {
  triggerId: string;
  label: string;
  upliftPoints: number;
  /* A plain English statement of the rule itself, for Model Explorer. */
  rule: string;
  test: (household: Household, timeline: readonly TimelineEvent[]) => boolean;
  describe: (household: Household) => string;
}

function eventWithinDays(event: TimelineEvent, days: number): boolean {
  const daysAgo = daysBeforeReference(event.event_date);
  return daysAgo >= 0 && daysAgo <= days;
}

function largeOutflowWithinDays(household: Household, timeline: readonly TimelineEvent[], days: number, ratioThreshold: number): boolean {
  return timeline.some((event) => {
    if (event.household_id !== household.household_id || !eventWithinDays(event, days)) return false;
    if (household.aum_total <= 0) return false;
    if (event.type === "large_transaction" && event.direction === "Outflow") {
      return event.amount / household.aum_total >= ratioThreshold;
    }
    if (event.type === "withdrawal" && !event.is_rmd) {
      return event.amount / household.aum_total >= ratioThreshold;
    }
    return false;
  });
}

function hasRmdWithdrawalWithinDays(household: Household, timeline: readonly TimelineEvent[], days: number): boolean {
  return timeline.some(
    (event) =>
      event.household_id === household.household_id &&
      event.type === "withdrawal" &&
      event.is_rmd &&
      eventWithinDays(event, days),
  );
}

const TRIGGER_DEFINITIONS: TriggerDefinition[] = [
  {
    triggerId: "majorWithdrawalLast30Days",
    label: "Major withdrawal in the last 30 days",
    upliftPoints: 8,
    rule: "Fires when an outflow of at least 5 percent of total assets appears in the last 30 days.",
    test: (household, timeline) => largeOutflowWithinDays(household, timeline, 30, 0.05),
    describe: () => "A withdrawal or large transaction of at least 5 percent of total assets occurred in the last 30 days.",
  },
  {
    triggerId: "threeOrMoreServiceIssues90Days",
    label: "Three or more service issues in the last 90 days",
    upliftPoints: 6,
    rule: "Fires when the household logged three or more service tickets in the last 90 days.",
    test: (household) => household.service_tickets_last_90_days_count >= 3,
    describe: (household) => `${household.service_tickets_last_90_days_count} service tickets were logged in the last 90 days.`,
  },
  {
    triggerId: "retirementWithin12Months",
    label: "Retirement within 12 months",
    upliftPoints: 5,
    rule: "Fires when the household is not already retired and the estimated retirement date is 12 months away or closer.",
    test: (household) =>
      household.retirement_status !== "Retired" &&
      household.months_to_retirement_estimate !== null &&
      household.months_to_retirement_estimate <= 12,
    describe: (household) => `Estimated retirement is about ${household.months_to_retirement_estimate} months away.`,
  },
  {
    triggerId: "rmdDueWithin6Months",
    label: "RMD due within 6 months",
    upliftPoints: 5,
    rule: "Fires when the household is subject to a required minimum distribution and has not taken one in the last 180 days.",
    /*
      Approximation: the schema has no explicit next RMD due date. A
      household subject to RMD that has not taken one in the last 180
      days is treated as approaching the annual deadline.
    */
    test: (household, timeline) => household.rmd_status && !hasRmdWithdrawalWithinDays(household, timeline, 180),
    describe: () => "This household is subject to a required minimum distribution and has not taken one recently.",
  },
  {
    triggerId: "accountClosureLast30Days",
    label: "Account closure in the last 30 days",
    upliftPoints: 10,
    rule: "Fires when a single transaction moved at least 15 percent of total assets out in the last 30 days.",
    /*
      Approximation: the schema has no explicit account status field. A
      single transaction moving at least 15 percent of total assets out in
      the last 30 days is treated as a closure like event.
    */
    test: (household, timeline) => largeOutflowWithinDays(household, timeline, 30, 0.15),
    describe: () => "A single recent transaction moved a large enough share of total assets to resemble an account closing out.",
  },
];

function categorize(value: number): ScoreCategory {
  if (value >= 67) return "High";
  if (value >= 34) return "Moderate";
  return "Low";
}

export interface PriorityResult {
  overallScore: number;
  category: ScoreCategory;
  triggers: PriorityTrigger[];
  summary: string;
}

export function computeOverallPriority(
  household: Household,
  timeline: TimelineEvent[],
  scores: {
    assetMovement: ModelScore;
    engagementPriority: ModelScore;
    planningOpportunity: ModelScore;
  },
): PriorityResult {
  const blended =
    scores.assetMovement.score * PRIORITY_WEIGHTS.assetMovement +
    scores.engagementPriority.score * PRIORITY_WEIGHTS.engagementPriority +
    scores.planningOpportunity.score * PRIORITY_WEIGHTS.planningOpportunity;

  const activeDefinitions = TRIGGER_DEFINITIONS.filter((definition) => definition.test(household, timeline));
  const upliftTotal = activeDefinitions.reduce((sum, definition) => sum + definition.upliftPoints, 0);

  const overallScore = Math.round(Math.min(100, Math.max(0, blended + upliftTotal)));

  const triggers: PriorityTrigger[] = activeDefinitions.map((definition) => ({
    trigger_id: definition.triggerId,
    label: definition.label,
    description: definition.describe(household),
    uplift_points: definition.upliftPoints,
  }));

  const summary =
    triggers.length === 0
      ? `Overall priority reflects a blend of the three model scores, weighted 40 percent asset movement, 35 percent engagement priority, and 25 percent planning opportunity.`
      : `Overall priority reflects a blend of the three model scores, plus ${triggers.length} business ${
          triggers.length === 1 ? "trigger" : "triggers"
        }: ${triggers.map((trigger) => trigger.label).join(", ")}.`;

  return {
    overallScore,
    category: categorize(overallScore),
    triggers,
    summary,
  };
}

/*
  A documentation view of the trigger rules, so Model Explorer can show the
  exact uplift values without a second copy of them drifting out of sync
  with the definitions that actually run.
*/
export const PRIORITY_TRIGGER_CATALOG = TRIGGER_DEFINITIONS.map((definition) => ({
  triggerId: definition.triggerId,
  label: definition.label,
  upliftPoints: definition.upliftPoints,
  rule: definition.rule,
}));

export function roundedBlend(scores: { assetMovement: number; engagementPriority: number; planningOpportunity: number }): number {
  return roundTo(
    scores.assetMovement * PRIORITY_WEIGHTS.assetMovement +
      scores.engagementPriority * PRIORITY_WEIGHTS.engagementPriority +
      scores.planningOpportunity * PRIORITY_WEIGHTS.planningOpportunity,
    2,
  );
}
