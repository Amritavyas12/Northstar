import type { Household } from "@/data/types/household";
import type { TimelineEvent } from "@/data/types/timeline";
import {
  ASSET_MOVEMENT_MODEL_ID,
  ASSET_MOVEMENT_MODEL_VERSION,
  computeAssetMovementFeatures,
} from "@/models/assetMovementModel";
import {
  ENGAGEMENT_PRIORITY_MODEL_ID,
  ENGAGEMENT_PRIORITY_MODEL_VERSION,
  computeEngagementPriorityFeatures,
} from "@/models/engagementPriorityModel";
import {
  PLANNING_OPPORTUNITY_MODEL_ID,
  PLANNING_OPPORTUNITY_MODEL_VERSION,
  computePlanningOpportunityFeatures,
} from "@/models/planningOpportunityModel";
import {
  ASSET_MOVEMENT_WEIGHTS,
  ENGAGEMENT_PRIORITY_TENURE_DAMPENER_POINTS,
  ENGAGEMENT_PRIORITY_WEIGHTS,
  PLANNING_OPPORTUNITY_WEIGHTS,
  type FeatureWeight,
} from "@/models/shared/weights";

/*
  Documentation metadata for Model Explorer. The weight numbers are never
  restated here, every entry points back at the same weight record the
  model itself uses, so the number a stakeholder reads on screen is the
  number that produced the score. Only the descriptive text lives here.
*/

export interface ModelFeatureDoc {
  key: string;
  description: string;
  direction: string;
  source: string;
}

export interface ScoredFeatureView {
  key: string;
  label: string;
  rawValueDisplay: string;
  normalizedValue: number;
  weight: number;
  contributionPoints: number;
  hasData: boolean;
}

export interface ModelDoc {
  id: string;
  label: string;
  version: string;
  polarity: "attention" | "opportunity";
  purpose: string;
  weights: Record<string, FeatureWeight>;
  features: ModelFeatureDoc[];
  formulaPlainEnglish: string[];
  thresholds: { band: string; range: string }[];
  limitations: string[];
  humanInTheLoop: string[];
  computeFeatures: (household: Household, timeline: readonly TimelineEvent[]) => ScoredFeatureView[];
}

const SHARED_HUMAN_IN_THE_LOOP = [
  "The score never triggers an action on its own. It ranks who may warrant a conversation.",
  "An advisor reviews the contributing factors before deciding whether to reach out.",
  "Every advisor action taken against a recommendation is written to the audit store with the model version, score, and top factors.",
  "The system never places a trade or moves money.",
];

export const MODEL_DOCS: ModelDoc[] = [
  {
    id: ASSET_MOVEMENT_MODEL_ID,
    label: "Asset Movement",
    version: ASSET_MOVEMENT_MODEL_VERSION,
    polarity: "attention",
    purpose:
      "Surfaces households where money appears to be moving in a way that may warrant a conversation: a run of large transactions, a meaningful outflow relative to total assets, or a recent liquidation. A high score is a prompt to understand what happened, never a prediction that a household intends to leave.",
    weights: ASSET_MOVEMENT_WEIGHTS,
    features: [
      {
        key: "recentLargeTransactionCount",
        description: "How many large transactions the household recorded in the last 180 days.",
        direction: "More transactions raise the score",
        source: "Household record, large_transactions_last_180_days_count",
      },
      {
        key: "recentOutflowRatio",
        description: "Outflows and non RMD withdrawals over the last 90 days as a share of total assets.",
        direction: "A larger share raises the score",
        source: "Timeline scan over the last 90 days",
      },
      {
        key: "netFlowYtdRatio",
        description: "Year to date net flow as a share of total assets. Only the negative side is read.",
        direction: "More negative flow raises the score",
        source: "Household record, net_flows_ytd_amount",
      },
      {
        key: "largeTransactionRecency",
        description: "How recently the most recent large transaction happened.",
        direction: "More recent raises the score",
        source: "Household record, days_since_last_large_transaction",
      },
      {
        key: "liquidationEventPresent",
        description: "Whether a large transaction or a sizable non RMD withdrawal happened in the last 30 days.",
        direction: "Present raises the score",
        source: "Timeline scan over the last 30 days",
      },
      {
        key: "concentrationFlag",
        description: "Whether the largest single position exceeds 25 percent of the portfolio.",
        direction: "Flagged raises the score",
        source: "Household record, concentration_flag",
      },
    ],
    formulaPlainEnglish: [
      "Each feature is converted to a value between 0 and 1 using the documented range for that feature.",
      "Each normalized value is multiplied by its weight, and the weighted values are added together.",
      "That total is divided by the combined weight of the features that actually applied to this household, so a feature with no data does not quietly cap the achievable score.",
      "The result is multiplied by 100, rounded, and clipped to the 0 to 100 range.",
    ],
    thresholds: [
      { band: "Low", range: "0 to 33" },
      { band: "Moderate", range: "34 to 66" },
      { band: "High", range: "67 to 100" },
    ],
    limitations: [
      "The schema carries no explicit account status field, so an account closing is approximated in the prioritization service as a single transaction moving at least 15 percent of total assets.",
      "A large but entirely benign transaction, such as a documented property purchase, is treated the same as an unexplained one unless the transaction category names the reason.",
      "Nothing in this model reads intent. It reads movement.",
    ],
    humanInTheLoop: SHARED_HUMAN_IN_THE_LOOP,
    computeFeatures: computeAssetMovementFeatures,
  },
  {
    id: ENGAGEMENT_PRIORITY_MODEL_ID,
    label: "Engagement Priority",
    version: ENGAGEMENT_PRIORITY_MODEL_VERSION,
    polarity: "attention",
    purpose:
      "Prioritizes which relationships may warrant a proactive engagement conversation: a long gap since the last meeting or contact, a run of service tickets, negative sentiment, or low meeting frequency. A long, quiet, but otherwise stable relationship is deliberately not treated as at risk.",
    weights: ENGAGEMENT_PRIORITY_WEIGHTS,
    features: [
      {
        key: "daysSinceLastMeeting",
        description: "Days since the last advisor meeting of any channel.",
        direction: "A longer gap raises the score",
        source: "Household record, days_since_last_meeting",
      },
      {
        key: "daysSinceLastContact",
        description: "Days since the last contact of any kind, including calls and email.",
        direction: "A longer gap raises the score",
        source: "Household record, days_since_last_contact_any_channel",
      },
      {
        key: "serviceTicketVolume",
        description: "Service tickets logged in the last 90 days.",
        direction: "More tickets raise the score",
        source: "Household record, service_tickets_last_90_days_count",
      },
      {
        key: "negativeSentiment",
        description: "Whether a service ticket in the recent window carried negative sentiment.",
        direction: "Present raises the score",
        source: "Household record, negative_sentiment_flag",
      },
      {
        key: "meetingFrequencyGap",
        description: "Meetings held in the last 12 months, read in reverse so fewer meetings raise the score.",
        direction: "Fewer meetings raise the score",
        source: "Household record, meetings_last_12_months_count",
      },
      {
        key: "tenureStabilityDampener",
        description:
          "A fixed reduction applied once when tenure exceeds 96 months and year to date flow has not turned negative. This is correlation rule 5 in the cohort documentation, a long quiet relationship is not automatically a troubled one.",
        direction: "Lowers the score when it applies",
        source: "Household record, tenure_months and net_flows_ytd_amount",
      },
    ],
    formulaPlainEnglish: [
      "Each weighted feature is converted to a value between 0 and 1 and multiplied by its weight.",
      "The weighted values are added, then divided by the combined weight of the features that applied, and multiplied by 100.",
      `If the tenure stability condition holds, a flat ${ENGAGEMENT_PRIORITY_TENURE_DAMPENER_POINTS} points are then subtracted. This adjustment sits outside the weighted sum on purpose, so it stays visible as a documented exception rather than hiding inside a weight.`,
      "The result is rounded and clipped to the 0 to 100 range.",
    ],
    thresholds: [
      { band: "Low", range: "0 to 33" },
      { band: "Moderate", range: "34 to 66" },
      { band: "High", range: "67 to 100" },
    ],
    limitations: [
      "Sentiment on a service ticket is a categorical field set when the synthetic data is generated, not the output of a real sentiment analysis system. A production version would need a defined source before this feature could carry the same weight.",
      "Contact recency says nothing about the quality of the contact.",
    ],
    humanInTheLoop: SHARED_HUMAN_IN_THE_LOOP,
    computeFeatures: computeEngagementPriorityFeatures,
  },
  {
    id: PLANNING_OPPORTUNITY_MODEL_ID,
    label: "Planning Opportunity",
    version: PLANNING_OPPORTUNITY_MODEL_VERSION,
    polarity: "opportunity",
    purpose:
      "Surfaces households where a planning conversation may be timely: goals without a completed plan, proximity to an estimated retirement date, a meaningful share of assets sitting held away, a recent transition, or a review that has gone stale. A strong score here is an opportunity worth exploring, never a certainty that the household wants to act.",
    weights: PLANNING_OPPORTUNITY_WEIGHTS,
    features: [
      {
        key: "planningGoalsGap",
        description: "The share of stated planning goals that do not yet have a completed plan behind them.",
        direction: "A wider gap raises the score",
        source: "Household record, planning_goals_count and planning_goals_with_plan_count",
      },
      {
        key: "retirementProximity",
        description: "How close the estimated retirement date is, read only for households that have not already retired.",
        direction: "Closer raises the score",
        source: "Household record, months_to_retirement_estimate and retirement_status",
      },
      {
        key: "heldAwayRatio",
        description: "Held away retirement balances as a share of total assets under management.",
        direction: "A larger share raises the score",
        source: "Household record, held_away_401k_estimate and held_away_ira_estimate",
      },
      {
        key: "recentTransitionEvent",
        description: "Whether a job change, retirement, or other life event was recorded in the last 12 months.",
        direction: "Present raises the score",
        source: "Household record, job_change_recent_flag and life_event_recent_flag",
      },
      {
        key: "reviewStaleness",
        description: "How long it has been since the last completed financial review.",
        direction: "A longer gap raises the score",
        source: "Household record, last_financial_review_date",
      },
    ],
    formulaPlainEnglish: [
      "Each feature is converted to a value between 0 and 1 using the documented range for that feature.",
      "Each normalized value is multiplied by its weight, and the weighted values are added together.",
      "That total is divided by the combined weight of the features that applied, so a household decades away from retirement is not penalized for a feature that does not apply to it.",
      "The result is multiplied by 100, rounded, and clipped to the 0 to 100 range.",
    ],
    thresholds: [
      { band: "Low", range: "0 to 33" },
      { band: "Moderate", range: "34 to 66" },
      { band: "Positive", range: "67 to 100" },
    ],
    limitations: [
      "Held away balances are advisor reported estimates by definition, since assets outside the firm are not directly visible. A stale estimate produces a stale score and there is no independent source here to cross check it against.",
      "Retirement proximity is a close proxy for age even though age itself is never read, which is why the age proxy sensitivity flag exists on the household record.",
    ],
    humanInTheLoop: SHARED_HUMAN_IN_THE_LOOP,
    computeFeatures: computePlanningOpportunityFeatures,
  },
];

export function getModelDoc(modelId: string): ModelDoc {
  return MODEL_DOCS.find((doc) => doc.id === modelId) ?? MODEL_DOCS[0];
}
