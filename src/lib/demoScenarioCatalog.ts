/*
  The guided demo path. Each entry maps a stakeholder facing label onto the
  demo_scenario_tag carried by exactly one household in the generated
  dataset, plus the model whose signals should be highlighted when the
  scenario opens.
*/
export interface DemoScenarioEntry {
  tag: string;
  label: string;
  highlightModelId: string;
}

export const DEMO_SCENARIOS: DemoScenarioEntry[] = [
  {
    tag: "demoElevatedAssetMovement",
    label: "Potential Asset Movement",
    highlightModelId: "assetMovementModel",
  },
  {
    tag: "demoHeldAwayRollover",
    label: "Retirement Planning Opportunity",
    highlightModelId: "planningOpportunityModel",
  },
  {
    tag: "demoServiceFriction",
    label: "Service Friction",
    highlightModelId: "engagementPriorityModel",
  },
  {
    tag: "demoApproachingRetirement",
    label: "Rollover Opportunity",
    highlightModelId: "planningOpportunityModel",
  },
  {
    tag: "demoActiveRmd",
    label: "RMD Conversation",
    highlightModelId: "planningOpportunityModel",
  },
  {
    tag: "demoHealthyEngaged",
    label: "Healthy Relationship",
    highlightModelId: "engagementPriorityModel",
  },
  {
    tag: "demoQuietLoyalWithSentimentException",
    label: "Quiet Loyal With A Sentiment Exception",
    highlightModelId: "engagementPriorityModel",
  },
  {
    tag: "demoNewRelationship",
    label: "New Relationship Under 18 Months",
    highlightModelId: "planningOpportunityModel",
  },
];
