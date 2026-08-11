/*
  Turns a model's computed features into the three things an advisor
  actually needs to see: the top three contributing factors, a plain
  English summary, and a confidence label. Every number here traces back
  to the same feature computation the model itself used to produce the
  score, never a second, separately maintained copy of the logic.
*/
import type { Household } from "@/data/types/household";
import type { ModelExplanation, ModelScore, ScoredHousehold, TopFactor } from "@/data/types/scoring";
import type { TimelineEvent } from "@/data/types/timeline";
import { roundTo } from "@/lib/formatters";
import {
  ASSET_MOVEMENT_MODEL_ID,
  computeAssetMovementFeatures,
  score as scoreAssetMovement,
} from "@/models/assetMovementModel";
import {
  ENGAGEMENT_PRIORITY_MODEL_ID,
  computeEngagementPriorityFeatures,
  score as scoreEngagementPriority,
} from "@/models/engagementPriorityModel";
import {
  PLANNING_OPPORTUNITY_MODEL_ID,
  computePlanningOpportunityFeatures,
  score as scorePlanningOpportunity,
} from "@/models/planningOpportunityModel";

interface ScoredFeature {
  key: string;
  label: string;
  rawValueDisplay: string;
  normalizedValue: number;
  weight: number;
  contributionPoints: number;
  hasData: boolean;
}

function contributionWeightLabel(weight: number): TopFactor["contribution_weight"] {
  const magnitude = Math.abs(weight);
  if (magnitude >= 0.2) return "High influence";
  if (magnitude >= 0.1) return "Medium influence";
  return "Low influence";
}

function buildFactorNarrative(feature: ScoredFeature): string {
  const points = Math.abs(roundTo(feature.contributionPoints, 1));
  const direction = feature.contributionPoints >= 0 ? "toward" : "away from";
  return `${feature.label}: ${feature.rawValueDisplay}, contributing about ${points} points ${direction} the score.`;
}

function toTopFactors(features: readonly ScoredFeature[]): TopFactor[] {
  const ranked = [...features].sort((a, b) => Math.abs(b.contributionPoints) - Math.abs(a.contributionPoints));
  return ranked.slice(0, 3).map((feature) => ({
    feature_name: feature.key,
    feature_label: feature.label,
    feature_value: feature.rawValueDisplay,
    normalized_value: roundTo(feature.normalizedValue, 3),
    weight: feature.weight,
    contribution_to_score: roundTo(feature.contributionPoints, 1),
    contribution_weight: contributionWeightLabel(feature.weight),
    direction: feature.contributionPoints >= 0 ? "Raises the score" : "Lowers the score",
    narrative: buildFactorNarrative(feature),
  }));
}

const CATEGORY_PHRASE: Record<ModelScore["category"], string> = {
  Low: "may not warrant attention this cycle",
  Moderate: "may warrant a closer look",
  High: "may warrant review this cycle",
  Positive: "may be worth a proactive conversation",
};

const LEADING_FACTOR_OPENING: Record<string, string> = {
  liquidationEventPresent: "A recent liquidation is the leading factor behind this score.",
  recentOutflowRatio: "Recent withdrawals and outflows relative to total assets are the leading factor behind this score.",
  recentLargeTransactionCount: "The volume of large transactions in the last 180 days is the leading factor behind this score.",
  netFlowYtdRatio: "The year to date flow direction is the leading factor behind this score.",
  daysSinceLastMeeting: "Time since the last advisor meeting is the leading factor behind this score.",
  daysSinceLastContact: "Time since the last contact of any kind is the leading factor behind this score.",
  serviceTicketVolume: "Recent service ticket volume is the leading factor behind this score.",
  negativeSentiment: "Recent negative service sentiment is the leading factor behind this score.",
  tenureStabilityDampener: "Sustained tenure and a flow that has not turned negative pull this score down.",
  heldAwayRatio: "The share of assets sitting held away is the leading factor behind this score.",
  planningGoalsGap: "The number of planning goals without a completed plan is the leading factor behind this score.",
  retirementProximity: "Proximity to the estimated retirement date is the leading factor behind this score.",
  recentTransitionEvent: "A recent job change or life event is the leading factor behind this score.",
  reviewStaleness: "Time since the last financial review is the leading factor behind this score.",
};

/*
  A fully active binary signal, such as a liquidation event or a recent
  transition, is worth naming even when its weighted contribution does not
  place it in the numeric top three. It is a single concrete fact rather
  than a graded measurement, and an advisor or reviewer reading the
  summary should not have to guess that it happened.
*/
function notableActiveFlags(features: readonly ScoredFeature[], topFactorKeys: ReadonlySet<string>): string[] {
  return features
    .filter((feature) => feature.normalizedValue >= 0.99 && feature.contributionPoints > 0 && !topFactorKeys.has(feature.key))
    .map((feature) => feature.label);
}

function buildSummary(score: ModelScore, topFactors: readonly TopFactor[], allFeatures: readonly ScoredFeature[]): string {
  const leading = topFactors[0];
  const opening = leading
    ? (LEADING_FACTOR_OPENING[leading.feature_name] ?? `${leading.feature_label} is the leading factor behind this score.`)
    : "No feature stands out on its own for this score.";
  const categoryPhrase = CATEGORY_PHRASE[score.category];
  const factorList = topFactors.map((factor) => factor.feature_label).join(", ");
  const topFactorKeys = new Set(topFactors.map((factor) => factor.feature_name));
  const notable = notableActiveFlags(allFeatures, topFactorKeys);
  const notableClause = notable.length > 0 ? ` Also on file: ${notable.join(", ")}.` : "";
  return `${opening} This household ${categoryPhrase}. Factors contributing to the score: ${factorList}.${notableClause}`;
}

function toExplanation(score: ModelScore, features: readonly ScoredFeature[]): ModelExplanation {
  const topFactors = toTopFactors(features);
  return {
    household_id: score.household_id,
    model_id: score.model_id,
    model_version: score.model_version,
    score: score.score,
    category: score.category,
    confidence: score.confidence,
    top_factors: topFactors,
    summary: buildSummary(score, topFactors, features),
    generated_at: score.generated_at,
  };
}

export interface ScoredExplanation {
  score: ModelScore;
  explanation: ModelExplanation;
}

export function explainAssetMovement(household: Household, timeline: TimelineEvent[]): ScoredExplanation {
  const modelScore = scoreAssetMovement(household, timeline);
  const features = computeAssetMovementFeatures(household, timeline);
  return { score: modelScore, explanation: toExplanation(modelScore, features) };
}

export function explainEngagementPriority(household: Household, timeline: TimelineEvent[]): ScoredExplanation {
  const modelScore = scoreEngagementPriority(household, timeline);
  const features = computeEngagementPriorityFeatures(household, timeline);
  return { score: modelScore, explanation: toExplanation(modelScore, features) };
}

export function explainPlanningOpportunity(household: Household, timeline: TimelineEvent[]): ScoredExplanation {
  const modelScore = scorePlanningOpportunity(household, timeline);
  const features = computePlanningOpportunityFeatures(household, timeline);
  return { score: modelScore, explanation: toExplanation(modelScore, features) };
}

export const EXPLAINABLE_MODEL_IDS = {
  assetMovement: ASSET_MOVEMENT_MODEL_ID,
  engagementPriority: ENGAGEMENT_PRIORITY_MODEL_ID,
  planningOpportunity: PLANNING_OPPORTUNITY_MODEL_ID,
} as const;

const MODEL_LABELS: Record<string, string> = {
  [ASSET_MOVEMENT_MODEL_ID]: "Asset movement",
  [ENGAGEMENT_PRIORITY_MODEL_ID]: "Engagement priority",
  [PLANNING_OPPORTUNITY_MODEL_ID]: "Planning opportunity",
};

/*
  A one line, human readable talking point for the leading factor behind a
  household's leading model. Every entry is phrased as something to raise
  in conversation, never as an instruction to execute a transaction.
*/
const SUGGESTED_CONVERSATION_BY_FEATURE: Record<string, string> = {
  liquidationEventPresent: "Ask about the recent liquidation and whether the proceeds have a home yet.",
  recentOutflowRatio: "Check in on the recent withdrawals and confirm they still line up with the plan.",
  recentLargeTransactionCount: "Walk through the recent large transactions together to confirm nothing was missed.",
  netFlowYtdRatio: "Talk through this year's flow direction and whether it reflects a planned change.",
  daysSinceLastMeeting: "Reach out to schedule a check in, it has been a while since the last meeting.",
  daysSinceLastContact: "Send a quick note, contact of any kind has been light lately.",
  serviceTicketVolume: "Follow up personally on the recent service tickets to close the loop.",
  negativeSentiment: "Address the recent negative service experience directly before it lingers.",
  heldAwayRatio: "Raise the idea of consolidating the held away retirement accounts here.",
  planningGoalsGap: "Revisit the planning goals that do not have a completed plan yet.",
  retirementProximity: "Start or continue the retirement income conversation given the timeline.",
  recentTransitionEvent: "Ask how the recent transition is going and whether it changes the plan.",
  reviewStaleness: "Offer a fresh financial review, the last one is due for a refresh.",
};

export interface HouseholdInsightSummary {
  who: string;
  why: string;
  suggestedConversation: string | null;
  leadingModelId: string;
  leadingModelLabel: string;
}

/*
  Picks the model with the highest score as the leading reason a household
  surfaced, then derives who, why, and what conversation from that model's
  own top factor. If the leading score is Low, there is nothing pressing
  enough to suggest a conversation, and suggestedConversation is null on
  purpose. The UI is responsible for rendering a graceful placeholder in
  that case rather than leaving the space blank.
*/
export function buildHouseholdInsightSummary(household: Household, scored: ScoredHousehold): HouseholdInsightSummary {
  const candidates = [
    { score: scored.asset_movement, explanation: scored.explanations.asset_movement },
    { score: scored.engagement_priority, explanation: scored.explanations.engagement_priority },
    { score: scored.planning_opportunity, explanation: scored.explanations.planning_opportunity },
  ];

  const leading = candidates.reduce((best, candidate) => (candidate.score.score > best.score.score ? candidate : best));
  const leadingFactor = leading.explanation.top_factors[0];

  const why = leadingFactor ? leadingFactor.narrative : leading.explanation.summary;
  const suggestedConversation =
    leading.score.score < 34 || !leadingFactor
      ? null
      : (SUGGESTED_CONVERSATION_BY_FEATURE[leadingFactor.feature_name] ??
        `Bring up ${leadingFactor.feature_label.toLowerCase()} at the next conversation.`);

  return {
    who: household.household_display_name,
    why,
    suggestedConversation,
    leadingModelId: leading.score.model_id,
    leadingModelLabel: MODEL_LABELS[leading.score.model_id] ?? leading.score.model_id,
  };
}

export interface ConversationLine {
  modelId: string;
  modelLabel: string;
  line: string;
}

/*
  A rule based composition across all three model outputs, not just the
  single leading one. Every model that clears its own Moderate threshold
  contributes one line, in a fixed order, so the guide always reads
  asset movement, then engagement priority, then planning opportunity when
  more than one applies. A model sitting at Low contributes nothing, since
  there is no factor worth raising in conversation for it.
*/
export function buildConversationGuide(scored: ScoredHousehold): ConversationLine[] {
  const candidates = [
    { score: scored.asset_movement, explanation: scored.explanations.asset_movement },
    { score: scored.engagement_priority, explanation: scored.explanations.engagement_priority },
    { score: scored.planning_opportunity, explanation: scored.explanations.planning_opportunity },
  ];

  const lines: ConversationLine[] = [];
  for (const candidate of candidates) {
    if (candidate.score.score < 34) continue;
    const factor = candidate.explanation.top_factors[0];
    if (!factor) continue;
    const line =
      SUGGESTED_CONVERSATION_BY_FEATURE[factor.feature_name] ??
      `Bring up ${factor.feature_label.toLowerCase()} at the next conversation.`;
    lines.push({
      modelId: candidate.score.model_id,
      modelLabel: MODEL_LABELS[candidate.score.model_id] ?? candidate.score.model_id,
      line,
    });
  }
  return lines;
}
