/*
  Feature overlap matrix, repeated at the top of all three model files so
  any one of them documents the full picture on its own.

  Field                                          assetMovement  engagementPriority  planningOpportunity
  large_transactions_last_180_days_count               X
  net_flows_ytd_amount                                 X              X (dampener only)
  days_since_last_large_transaction                    X
  concentration_flag                                   X
  timeline large_transaction / withdrawal scan         X
  days_since_last_meeting                                             X
  days_since_last_contact_any_channel                                 X
  service_tickets_last_90_days_count                                  X
  negative_sentiment_flag                                             X
  meetings_last_12_months_count                                       X
  tenure_months                                                       X (dampener only)
  planning_goals_count / planning_goals_with_plan_count                                     X
  months_to_retirement_estimate                                                             X
  held_away_401k_estimate / held_away_ira_estimate                                          X
  job_change_recent_flag / life_event_recent_flag                                           X
  last_financial_review_date                                                                X

  This model shares no field at all with assetMovementModel, and shares no
  field with engagementPriorityModel either. It looks for an opportunity to
  have a planning conversation: goals without a completed plan, proximity
  to an estimated retirement date, a meaningful share of assets sitting
  held away, a recent transition, or a review that has gone stale. A high
  score here is framed as a positive opportunity signal, never as a
  certainty that a household wants to act.
*/
import type { Household } from "@/data/types/household";
import type { ModelScore, ScoreCategory } from "@/data/types/scoring";
import type { TimelineEvent } from "@/data/types/timeline";
import { deriveConfidence, scoreMarginFromThresholds } from "@/models/shared/confidence";
import { normalizeBoolean, normalizeInverseLinear, normalizeLinear, normalizeNullable } from "@/models/shared/normalization";
import { daysBeforeReference } from "@/models/shared/referenceDate";
import { weightedScoreFromFeatures } from "@/models/shared/scoreAggregation";
import { PLANNING_OPPORTUNITY_WEIGHTS } from "@/models/shared/weights";

export const PLANNING_OPPORTUNITY_MODEL_ID = "planningOpportunityModel";
export const PLANNING_OPPORTUNITY_MODEL_VERSION = "1.0.0";

export interface PlanningOpportunityFeature {
  key: string;
  label: string;
  rawValueDisplay: string;
  normalizedValue: number;
  weight: number;
  contributionPoints: number;
  hasData: boolean;
}

export function computePlanningOpportunityFeatures(
  household: Household,
  _timeline: readonly TimelineEvent[],
): PlanningOpportunityFeature[] {
  const w = PLANNING_OPPORTUNITY_WEIGHTS;

  const goalsGapRatio =
    household.planning_goals_count > 0
      ? (household.planning_goals_count - household.planning_goals_with_plan_count) / household.planning_goals_count
      : 0;
  const goalsGapNormalized = normalizeLinear(goalsGapRatio, 0, 1);

  const retirementRelevant = household.retirement_status !== "Retired";
  const retirementProximityNormalized =
    retirementRelevant && household.months_to_retirement_estimate !== null
      ? normalizeInverseLinear(household.months_to_retirement_estimate, 0, 36)
      : 0;

  const heldAwayRatio =
    household.aum_total > 0
      ? (household.held_away_401k_estimate + household.held_away_ira_estimate) / household.aum_total
      : 0;
  const heldAwayNormalized = normalizeLinear(heldAwayRatio, 0, 0.6);

  const recentTransition = household.job_change_recent_flag || household.life_event_recent_flag;
  const recentTransitionNormalized = normalizeBoolean(recentTransition);

  const reviewStalenessNormalized = normalizeNullable(household.last_financial_review_date, (date) =>
    normalizeLinear(daysBeforeReference(date), 0, 730),
  );

  return [
    {
      key: "planningGoalsGap",
      label: w.planningGoalsGap.label,
      rawValueDisplay: `${household.planning_goals_count - household.planning_goals_with_plan_count} of ${household.planning_goals_count} goals without a plan`,
      normalizedValue: goalsGapNormalized,
      weight: w.planningGoalsGap.weight,
      contributionPoints: goalsGapNormalized * w.planningGoalsGap.weight * 100,
      hasData: true,
    },
    {
      key: "retirementProximity",
      label: w.retirementProximity.label,
      rawValueDisplay:
        household.months_to_retirement_estimate === null
          ? "Not applicable"
          : `${household.months_to_retirement_estimate} months`,
      normalizedValue: retirementProximityNormalized,
      weight: w.retirementProximity.weight,
      contributionPoints: retirementProximityNormalized * w.retirementProximity.weight * 100,
      hasData: retirementRelevant && household.months_to_retirement_estimate !== null,
    },
    {
      key: "heldAwayRatio",
      label: w.heldAwayRatio.label,
      rawValueDisplay: `${(heldAwayRatio * 100).toFixed(1)} percent of total assets`,
      normalizedValue: heldAwayNormalized,
      weight: w.heldAwayRatio.weight,
      contributionPoints: heldAwayNormalized * w.heldAwayRatio.weight * 100,
      hasData: true,
    },
    {
      key: "recentTransitionEvent",
      label: w.recentTransitionEvent.label,
      rawValueDisplay: recentTransition ? "Yes, within the last 12 months" : "None in the last 12 months",
      normalizedValue: recentTransitionNormalized,
      weight: w.recentTransitionEvent.weight,
      contributionPoints: recentTransitionNormalized * w.recentTransitionEvent.weight * 100,
      hasData: true,
    },
    {
      key: "reviewStaleness",
      label: w.reviewStaleness.label,
      rawValueDisplay:
        household.last_financial_review_date === null
          ? "No review on file"
          : `${daysBeforeReference(household.last_financial_review_date)} days ago`,
      normalizedValue: reviewStalenessNormalized,
      weight: w.reviewStaleness.weight,
      contributionPoints: reviewStalenessNormalized * w.reviewStaleness.weight * 100,
      hasData: household.last_financial_review_date !== null,
    },
  ];
}

function categorize(value: number): ScoreCategory {
  if (value >= 67) return "Positive";
  if (value >= 34) return "Moderate";
  return "Low";
}

export function score(household: Household, timeline: TimelineEvent[]): ModelScore {
  const features = computePlanningOpportunityFeatures(household, timeline);
  const rawScore = weightedScoreFromFeatures(features);
  const finalScore = Math.round(Math.min(100, Math.max(0, rawScore)));
  const coverage = features.filter((feature) => feature.hasData).length / features.length;
  const confidence = deriveConfidence({
    featureCoverage: coverage,
    scoreMargin: scoreMarginFromThresholds(finalScore),
  });

  return {
    household_id: household.household_id,
    model_id: PLANNING_OPPORTUNITY_MODEL_ID,
    model_version: PLANNING_OPPORTUNITY_MODEL_VERSION,
    score: finalScore,
    category: categorize(finalScore),
    confidence,
    generated_at: new Date().toISOString(),
  };
}
