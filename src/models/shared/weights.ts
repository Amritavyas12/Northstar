/*
  Single source of truth for every model's feature weights. Model Explorer
  reads directly from these three records, so a stakeholder can see the
  exact number driving a score without opening a model file. Weights
  within a model sum to 1.0. Changing a weight here changes every score the
  next time the affected model runs.
*/

export interface FeatureWeight {
  weight: number;
  label: string;
}

export const ASSET_MOVEMENT_WEIGHTS: Record<string, FeatureWeight> = {
  recentLargeTransactionCount: { weight: 0.25, label: "Large transactions in the last 180 days" },
  recentOutflowRatio: { weight: 0.25, label: "Recent withdrawals and outflows relative to total assets" },
  netFlowYtdRatio: { weight: 0.2, label: "Year to date net flow relative to total assets" },
  largeTransactionRecency: { weight: 0.15, label: "Days since the last large transaction" },
  liquidationEventPresent: { weight: 0.1, label: "Recent liquidation or large distribution event" },
  concentrationFlag: { weight: 0.05, label: "Portfolio concentration flag" },
};

export const ENGAGEMENT_PRIORITY_WEIGHTS: Record<string, FeatureWeight> = {
  daysSinceLastMeeting: { weight: 0.25, label: "Days since the last advisor meeting" },
  daysSinceLastContact: { weight: 0.15, label: "Days since the last contact of any kind" },
  serviceTicketVolume: { weight: 0.2, label: "Service tickets in the last 90 days" },
  negativeSentiment: { weight: 0.2, label: "Recent negative service sentiment" },
  meetingFrequencyGap: { weight: 0.2, label: "Meetings in the last 12 months" },
};

/*
  Correlation rule 5 in docs/correlations.md: sustained tenure with a flow
  that is not negative should pull the engagement priority score down,
  even when contact has been sparse. This is a fixed point deduction
  rather than a weighted feature, applied once as a documented exception,
  not folded into the weighted sum above.
*/
export const ENGAGEMENT_PRIORITY_TENURE_DAMPENER_POINTS = 15;

export const PLANNING_OPPORTUNITY_WEIGHTS: Record<string, FeatureWeight> = {
  planningGoalsGap: { weight: 0.25, label: "Planning goals without a completed plan" },
  retirementProximity: { weight: 0.2, label: "Closeness to the estimated retirement date" },
  heldAwayRatio: { weight: 0.3, label: "Held away assets relative to total assets" },
  recentTransitionEvent: { weight: 0.15, label: "Recent job change, retirement, or other life event" },
  reviewStaleness: { weight: 0.1, label: "Time since the last financial review" },
};
