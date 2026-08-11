export type SignalWeight = "High influence" | "Medium influence" | "Low influence";

export interface ModelFeature {
  name: string;
  weight: SignalWeight;
}

export interface SignalModel {
  id: string;
  name: string;
  shortName: string;
  purpose: string;
  businessQuestion: string;
  sampleSignal: string;
  scoreRangeLabel: string;
  bands: { label: string; description: string }[];
  features: ModelFeature[];
}

export const signalModels: SignalModel[] = [
  {
    id: "attrition",
    name: "Household Attrition Signal",
    shortName: "Attrition Signal",
    purpose:
      "Surface households showing elevated signals of relationship disengagement, so an advisor can reach out before a transition occurs.",
    businessQuestion: "Which households may warrant a proactive conversation this cycle?",
    sampleSignal:
      "A decline in digital engagement paired with a reduced meeting cadence over two quarters.",
    scoreRangeLabel: "0 to 100, grouped into Low, Moderate, and Elevated bands",
    bands: [
      { label: "Low", description: "Engagement and activity are consistent with the household history." },
      { label: "Moderate", description: "One or more factors have shifted and may warrant a light touch check in." },
      { label: "Elevated", description: "Several factors point toward disengagement and a conversation may be timely." },
    ],
    features: [
      { name: "Meeting cadence trend", weight: "High influence" },
      { name: "Digital engagement trend", weight: "High influence" },
      { name: "Net flow direction", weight: "Medium influence" },
      { name: "Service ticket sentiment", weight: "Medium influence" },
      { name: "Household tenure", weight: "Low influence" },
    ],
  },
  {
    id: "opportunity",
    name: "Life Transition Opportunity Signal",
    shortName: "Opportunity Signal",
    purpose:
      "Identify households where account activity and demographic factors together suggest an emerging life transition and an unmet financial need.",
    businessQuestion:
      "Which households may benefit from a proactive conversation about a life transition, such as a business sale or a retirement milestone?",
    sampleSignal:
      "A large inbound deposit combined with an approaching age milestone on file.",
    scoreRangeLabel: "0 to 100, grouped into Low, Moderate, and Elevated bands",
    bands: [
      { label: "Low", description: "No notable transition pattern is present in the recent data." },
      { label: "Moderate", description: "A single contributing factor is present and may be worth noting." },
      { label: "Elevated", description: "Multiple contributing factors align, suggesting a conversation may be timely." },
    ],
    features: [
      { name: "Deposit pattern anomaly", weight: "High influence" },
      { name: "Age band proximity to a milestone", weight: "Medium influence" },
      { name: "Dependent status change", weight: "Medium influence" },
      { name: "Account consolidation activity", weight: "Medium influence" },
      { name: "External asset mentions in notes", weight: "Low influence" },
    ],
  },
  {
    id: "alignment",
    name: "Portfolio Alignment Signal",
    shortName: "Alignment Signal",
    purpose:
      "Flag portfolios whose realized exposure may have drifted from the household stated objective and risk tolerance.",
    businessQuestion:
      "Which portfolios may warrant a review against the household stated risk tolerance and objective?",
    sampleSignal:
      "Equity allocation drift beyond a defined band relative to the target model.",
    scoreRangeLabel: "0 to 100, grouped into Low, Moderate, and Elevated bands",
    bands: [
      { label: "Low", description: "Realized exposure sits within the expected band for the stated objective." },
      { label: "Moderate", description: "Exposure has drifted modestly and may warrant monitoring." },
      { label: "Elevated", description: "Exposure has drifted meaningfully and a review conversation may be timely." },
    ],
    features: [
      { name: "Allocation drift magnitude", weight: "High influence" },
      { name: "Volatility exposure change", weight: "High influence" },
      { name: "Concentration in a single position", weight: "Medium influence" },
      { name: "Rebalance recency", weight: "Medium influence" },
      { name: "Objective mismatch flag", weight: "Medium influence" },
    ],
  },
];
