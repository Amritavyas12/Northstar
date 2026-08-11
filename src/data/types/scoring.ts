/*
  Types for what a model produces, how that output is explained to an
  advisor, how it becomes a ranked list, and how an advisor action against
  it is logged. ScoreCategory is the single source of truth for the four
  category labels used everywhere a score is shown, including the
  ScoreBadge component under src/components/design, which imports it
  indirectly through src/lib/scoreCategory.ts.

  ConfidenceLevel is deliberately a label, not a number. A percentage
  invites a false sense of precision that this prototype cannot back up, so
  every surface, including this type, only ever carries Low, Moderate, or
  High.
*/

export type ScoreCategory = "Low" | "Moderate" | "High" | "Positive";

export type ConfidenceLevel = "Low" | "Moderate" | "High";

export interface ModelScore {
  household_id: string;
  model_id: string;
  model_version: string;
  score: number;
  category: ScoreCategory;
  confidence: ConfidenceLevel;
  generated_at: string;
}

export interface TopFactor {
  feature_name: string;
  /* A human readable label for the feature, suitable for direct display. */
  feature_label: string;
  /* The raw underlying value, formatted for a person to read. */
  feature_value: string;
  /* The same value normalized to the 0 to 1 scale the model actually uses. */
  normalized_value: number;
  /* The model weight applied to this feature, on the same scale documented in weights.ts. */
  weight: number;
  /* How many of the final 0 to 100 points this factor is responsible for. */
  contribution_to_score: number;
  contribution_weight: "High influence" | "Medium influence" | "Low influence";
  direction: "Raises the score" | "Lowers the score";
  narrative: string;
}

export interface ModelExplanation {
  household_id: string;
  model_id: string;
  model_version: string;
  score: number;
  category: ScoreCategory;
  confidence: ConfidenceLevel;
  top_factors: TopFactor[];
  summary: string;
  generated_at: string;
}

export interface PrioritizedInsight {
  insight_id: string;
  household_id: string;
  model_id: string;
  score: number;
  category: ScoreCategory;
  who: string;
  why: string;
  suggested_conversation: string;
  priority_rank: number;
  generated_at: string;
}

/*
  A transparent, bounded reason the overall priority score moved beyond the
  weighted blend of the three model scores. Every trigger that fires is
  visible in the explanation, so an uplift never happens silently.
*/
export interface PriorityTrigger {
  trigger_id: string;
  label: string;
  description: string;
  uplift_points: number;
}

/*
  The single object the advisor workspace renders for a household: all
  three model scores, an explanation for each, the composite priority that
  blends them, and whatever business triggers pushed that composite beyond
  the plain weighted average.
*/
export interface ScoredHousehold {
  household_id: string;
  generated_at: string;
  asset_movement: ModelScore;
  engagement_priority: ModelScore;
  planning_opportunity: ModelScore;
  explanations: {
    asset_movement: ModelExplanation;
    engagement_priority: ModelExplanation;
    planning_opportunity: ModelExplanation;
  };
  overall_priority_score: number;
  overall_priority_category: ScoreCategory;
  active_triggers: PriorityTrigger[];
  priority_summary: string;
}

export type AdvisorAction =
  | "Viewed"
  | "MarkedUseful"
  | "MarkedNotUseful"
  | "ConfirmedForOutreach"
  | "Dismissed"
  | "Snoozed"
  | "CompletedConversation";

export interface AuditRecord {
  audit_id: string;
  household_id: string;
  model_id: string;
  model_version: string;
  score: number;
  top_factors: TopFactor[];
  action: AdvisorAction;
  advisor_id: string;
  notes: string | null;
  recorded_at: string;
}
