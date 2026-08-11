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

  Only net_flows_ytd_amount is read by more than one model. Here it only
  ever participates in the tenure stability dampener below, checked as
  non negative or negative, never as a graded magnitude the way
  assetMovementModel uses it. Every other field belongs to exactly one
  model.

  This model looks for signs a relationship needs an engagement
  conversation: a long gap since the last meeting or contact, a run of
  service tickets, negative sentiment, and low meeting frequency. Sustained
  tenure with a flow that has not turned negative pulls the score back
  down, per correlation rule 5 in docs/correlations.md, a long, quiet
  relationship is not automatically an at risk one.
*/
import type { Household } from "@/data/types/household";
import type { ModelScore, ScoreCategory } from "@/data/types/scoring";
import type { TimelineEvent } from "@/data/types/timeline";
import { deriveConfidence, scoreMarginFromThresholds } from "@/models/shared/confidence";
import { normalizeBoolean, normalizeInverseLinear, normalizeLinear } from "@/models/shared/normalization";
import { weightedScoreFromFeatures } from "@/models/shared/scoreAggregation";
import { ENGAGEMENT_PRIORITY_TENURE_DAMPENER_POINTS, ENGAGEMENT_PRIORITY_WEIGHTS } from "@/models/shared/weights";

const TENURE_DAMPENER_KEY = "tenureStabilityDampener";

export const ENGAGEMENT_PRIORITY_MODEL_ID = "engagementPriorityModel";
export const ENGAGEMENT_PRIORITY_MODEL_VERSION = "1.0.0";

export interface EngagementPriorityFeature {
  key: string;
  label: string;
  rawValueDisplay: string;
  normalizedValue: number;
  weight: number;
  contributionPoints: number;
  hasData: boolean;
}

function tenureStabilityDampenerActive(household: Household): boolean {
  return household.tenure_months > 96 && household.net_flows_ytd_amount >= 0;
}

export function computeEngagementPriorityFeatures(
  household: Household,
  _timeline: readonly TimelineEvent[],
): EngagementPriorityFeature[] {
  const w = ENGAGEMENT_PRIORITY_WEIGHTS;

  const meetingGapNormalized = normalizeLinear(household.days_since_last_meeting, 0, 400);
  const contactGapNormalized = normalizeLinear(household.days_since_last_contact_any_channel, 0, 200);
  const ticketVolumeNormalized = normalizeLinear(household.service_tickets_last_90_days_count, 0, 5);
  const negativeSentimentNormalized = normalizeBoolean(household.negative_sentiment_flag);
  const frequencyGapNormalized = normalizeInverseLinear(household.meetings_last_12_months_count, 0, 6);

  const features: EngagementPriorityFeature[] = [
    {
      key: "daysSinceLastMeeting",
      label: w.daysSinceLastMeeting.label,
      rawValueDisplay: `${household.days_since_last_meeting} days`,
      normalizedValue: meetingGapNormalized,
      weight: w.daysSinceLastMeeting.weight,
      contributionPoints: meetingGapNormalized * w.daysSinceLastMeeting.weight * 100,
      hasData: true,
    },
    {
      key: "daysSinceLastContact",
      label: w.daysSinceLastContact.label,
      rawValueDisplay: `${household.days_since_last_contact_any_channel} days`,
      normalizedValue: contactGapNormalized,
      weight: w.daysSinceLastContact.weight,
      contributionPoints: contactGapNormalized * w.daysSinceLastContact.weight * 100,
      hasData: true,
    },
    {
      key: "serviceTicketVolume",
      label: w.serviceTicketVolume.label,
      rawValueDisplay: `${household.service_tickets_last_90_days_count} in 90 days`,
      normalizedValue: ticketVolumeNormalized,
      weight: w.serviceTicketVolume.weight,
      contributionPoints: ticketVolumeNormalized * w.serviceTicketVolume.weight * 100,
      hasData: true,
    },
    {
      key: "negativeSentiment",
      label: w.negativeSentiment.label,
      rawValueDisplay: household.negative_sentiment_flag ? "Present" : "Not present",
      normalizedValue: negativeSentimentNormalized,
      weight: w.negativeSentiment.weight,
      contributionPoints: negativeSentimentNormalized * w.negativeSentiment.weight * 100,
      hasData: true,
    },
    {
      key: "meetingFrequencyGap",
      label: w.meetingFrequencyGap.label,
      rawValueDisplay: `${household.meetings_last_12_months_count} in the last 12 months`,
      normalizedValue: frequencyGapNormalized,
      weight: w.meetingFrequencyGap.weight,
      contributionPoints: frequencyGapNormalized * w.meetingFrequencyGap.weight * 100,
      hasData: true,
    },
  ];

  if (tenureStabilityDampenerActive(household)) {
    features.push({
      key: TENURE_DAMPENER_KEY,
      label: "Sustained tenure with a flow that has not turned negative",
      rawValueDisplay: `${household.tenure_months} months of tenure, flow not negative`,
      normalizedValue: 1,
      weight: -(ENGAGEMENT_PRIORITY_TENURE_DAMPENER_POINTS / 100),
      contributionPoints: -ENGAGEMENT_PRIORITY_TENURE_DAMPENER_POINTS,
      hasData: true,
    });
  }

  return features;
}

function categorize(value: number): ScoreCategory {
  if (value >= 67) return "High";
  if (value >= 34) return "Moderate";
  return "Low";
}

export function score(household: Household, timeline: TimelineEvent[]): ModelScore {
  const features = computeEngagementPriorityFeatures(household, timeline);
  const gradedFeatures = features.filter((feature) => feature.key !== TENURE_DAMPENER_KEY);
  const dampener = features.find((feature) => feature.key === TENURE_DAMPENER_KEY);
  const rawScore = weightedScoreFromFeatures(gradedFeatures) + (dampener?.contributionPoints ?? 0);
  const finalScore = Math.round(Math.min(100, Math.max(0, rawScore)));
  const coverage = features.filter((feature) => feature.hasData).length / features.length;
  const confidence = deriveConfidence({
    featureCoverage: coverage,
    scoreMargin: scoreMarginFromThresholds(finalScore),
  });

  return {
    household_id: household.household_id,
    model_id: ENGAGEMENT_PRIORITY_MODEL_ID,
    model_version: ENGAGEMENT_PRIORITY_MODEL_VERSION,
    score: finalScore,
    category: categorize(finalScore),
    confidence,
    generated_at: new Date().toISOString(),
  };
}
