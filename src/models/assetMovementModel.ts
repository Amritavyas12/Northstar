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

  Only net_flows_ytd_amount is read by more than one model, and the two
  models use it two different ways: assetMovementModel treats it as a
  graded magnitude and direction signal, engagementPriorityModel only
  checks whether it is non negative as part of a fixed point dampener, per
  correlation rule 5 in docs/correlations.md. Every other field belongs to
  exactly one model, so the three scores move independently across the
  book rather than tracking each other.

  This model looks for money in motion: recent large transactions, a
  meaningful outflow relative to the household total, and a liquidation or
  large distribution in the last 30 days. A high score is a signal to
  understand what happened, not a prediction that the household is
  leaving.
*/
import type { Household } from "@/data/types/household";
import type { ModelScore, ScoreCategory } from "@/data/types/scoring";
import type { TimelineEvent } from "@/data/types/timeline";
import { deriveConfidence, scoreMarginFromThresholds } from "@/models/shared/confidence";
import { normalizeBoolean, normalizeInverseLinear, normalizeLinear, normalizeNullable } from "@/models/shared/normalization";
import { daysBeforeReference } from "@/models/shared/referenceDate";
import { weightedScoreFromFeatures } from "@/models/shared/scoreAggregation";
import { formatSignedPercent } from "@/lib/formatters";
import { ASSET_MOVEMENT_WEIGHTS } from "@/models/shared/weights";

export const ASSET_MOVEMENT_MODEL_ID = "assetMovementModel";
export const ASSET_MOVEMENT_MODEL_VERSION = "1.0.0";

export interface AssetMovementFeature {
  key: keyof typeof ASSET_MOVEMENT_WEIGHTS;
  label: string;
  rawValueDisplay: string;
  normalizedValue: number;
  weight: number;
  contributionPoints: number;
  hasData: boolean;
}

function recentOutflowRatio(household: Household, timeline: readonly TimelineEvent[]): number {
  let outflow = 0;
  for (const event of timeline) {
    if (event.household_id !== household.household_id) continue;
    const daysAgo = daysBeforeReference(event.event_date);
    if (daysAgo < 0 || daysAgo > 90) continue;
    if (event.type === "large_transaction" && event.direction === "Outflow") {
      outflow += event.amount;
    } else if (event.type === "withdrawal" && !event.is_rmd) {
      outflow += event.amount;
    }
  }
  return household.aum_total > 0 ? outflow / household.aum_total : 0;
}

function hasRecentLiquidationEvent(household: Household, timeline: readonly TimelineEvent[]): boolean {
  return timeline.some((event) => {
    if (event.household_id !== household.household_id) return false;
    const daysAgo = daysBeforeReference(event.event_date);
    if (daysAgo < 0 || daysAgo > 30) return false;
    if (event.type === "large_transaction") return true;
    if (event.type === "withdrawal" && !event.is_rmd) {
      return household.aum_total > 0 && event.amount / household.aum_total >= 0.05;
    }
    return false;
  });
}

export function computeAssetMovementFeatures(
  household: Household,
  timeline: readonly TimelineEvent[],
): AssetMovementFeature[] {
  const w = ASSET_MOVEMENT_WEIGHTS;

  const countNormalized = normalizeLinear(household.large_transactions_last_180_days_count, 0, 4);
  const outflowRatio = recentOutflowRatio(household, timeline);
  const outflowNormalized = normalizeLinear(outflowRatio, 0, 0.25);
  const netFlowRatio = household.aum_total > 0 ? household.net_flows_ytd_amount / household.aum_total : 0;
  const netFlowNormalized = normalizeLinear(Math.max(0, -netFlowRatio), 0, 0.3);
  const recencyNormalized = normalizeNullable(household.days_since_last_large_transaction, (days) =>
    normalizeInverseLinear(days, 0, 180),
  );
  const liquidationPresent = hasRecentLiquidationEvent(household, timeline);
  const liquidationNormalized = normalizeBoolean(liquidationPresent);
  const concentrationNormalized = normalizeBoolean(household.concentration_flag);

  return [
    {
      key: "recentLargeTransactionCount",
      label: w.recentLargeTransactionCount.label,
      rawValueDisplay: `${household.large_transactions_last_180_days_count} in 180 days`,
      normalizedValue: countNormalized,
      weight: w.recentLargeTransactionCount.weight,
      contributionPoints: countNormalized * w.recentLargeTransactionCount.weight * 100,
      hasData: true,
    },
    {
      key: "recentOutflowRatio",
      label: w.recentOutflowRatio.label,
      rawValueDisplay: `${(outflowRatio * 100).toFixed(1)} percent of total assets in 90 days`,
      normalizedValue: outflowNormalized,
      weight: w.recentOutflowRatio.weight,
      contributionPoints: outflowNormalized * w.recentOutflowRatio.weight * 100,
      hasData: true,
    },
    {
      key: "netFlowYtdRatio",
      label: w.netFlowYtdRatio.label,
      rawValueDisplay: `${formatSignedPercent(netFlowRatio)} of total assets year to date`,
      normalizedValue: netFlowNormalized,
      weight: w.netFlowYtdRatio.weight,
      contributionPoints: netFlowNormalized * w.netFlowYtdRatio.weight * 100,
      hasData: true,
    },
    {
      key: "largeTransactionRecency",
      label: w.largeTransactionRecency.label,
      rawValueDisplay:
        household.days_since_last_large_transaction === null
          ? "No large transaction on file"
          : `${household.days_since_last_large_transaction} days ago`,
      normalizedValue: recencyNormalized,
      weight: w.largeTransactionRecency.weight,
      contributionPoints: recencyNormalized * w.largeTransactionRecency.weight * 100,
      hasData: household.days_since_last_large_transaction !== null,
    },
    {
      key: "liquidationEventPresent",
      label: w.liquidationEventPresent.label,
      rawValueDisplay: liquidationPresent ? "Yes, within the last 30 days" : "None in the last 30 days",
      normalizedValue: liquidationNormalized,
      weight: w.liquidationEventPresent.weight,
      contributionPoints: liquidationNormalized * w.liquidationEventPresent.weight * 100,
      hasData: true,
    },
    {
      key: "concentrationFlag",
      label: w.concentrationFlag.label,
      rawValueDisplay: household.concentration_flag ? "Flagged" : "Not flagged",
      normalizedValue: concentrationNormalized,
      weight: w.concentrationFlag.weight,
      contributionPoints: concentrationNormalized * w.concentrationFlag.weight * 100,
      hasData: true,
    },
  ];
}

function categorize(value: number): ScoreCategory {
  if (value >= 67) return "High";
  if (value >= 34) return "Moderate";
  return "Low";
}

export function score(household: Household, timeline: TimelineEvent[]): ModelScore {
  const features = computeAssetMovementFeatures(household, timeline);
  const rawScore = weightedScoreFromFeatures(features);
  const finalScore = Math.round(Math.min(100, Math.max(0, rawScore)));
  const coverage = features.filter((feature) => feature.hasData).length / features.length;
  const confidence = deriveConfidence({
    featureCoverage: coverage,
    scoreMargin: scoreMarginFromThresholds(finalScore),
  });

  return {
    household_id: household.household_id,
    model_id: ASSET_MOVEMENT_MODEL_ID,
    model_version: ASSET_MOVEMENT_MODEL_VERSION,
    score: finalScore,
    category: categorize(finalScore),
    confidence,
    generated_at: new Date().toISOString(),
  };
}
