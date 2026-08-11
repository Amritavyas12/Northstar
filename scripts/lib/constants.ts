export const DEFAULT_SEED = "northstar_practice_intelligence_v1";

export const TOTAL_HOUSEHOLDS = 400;

export const PRIMARY_ADVISOR_ID = "advisor_alex_morgan";

export const FIRM_NAME = "Northstar Wealth";

export type CohortId =
  | "healthy_engaged"
  | "quiet_loyal"
  | "approaching_retirement"
  | "active_rmd"
  | "service_friction"
  | "elevated_asset_movement"
  | "held_away_rollover"
  | "new_relationship";

export interface CohortDefinition {
  id: CohortId;
  label: string;
  targetProportion: number;
  targetCount: number;
}

/*
  Proportions and labels mirror docs/cohorts.md exactly. targetCount is
  targetProportion applied to TOTAL_HOUSEHOLDS, and the eight values sum to
  TOTAL_HOUSEHOLDS with no remainder, so cohort allocation never has to
  round.
*/
export const COHORT_DEFINITIONS: CohortDefinition[] = [
  { id: "healthy_engaged", label: "Healthy engaged relationships", targetProportion: 0.35, targetCount: 140 },
  { id: "quiet_loyal", label: "Quiet loyal relationships", targetProportion: 0.15, targetCount: 60 },
  { id: "approaching_retirement", label: "Approaching retirement with planning opportunity", targetProportion: 0.12, targetCount: 48 },
  { id: "active_rmd", label: "Active RMD population", targetProportion: 0.08, targetCount: 32 },
  { id: "service_friction", label: "Service friction", targetProportion: 0.06, targetCount: 24 },
  { id: "elevated_asset_movement", label: "Elevated asset movement signal", targetProportion: 0.10, targetCount: 40 },
  { id: "held_away_rollover", label: "Held away rollover opportunity", targetProportion: 0.08, targetCount: 32 },
  { id: "new_relationship", label: "New relationships under 18 months", targetProportion: 0.06, targetCount: 24 },
];

/*
  Household segment bands, matching the table in docs/correlations.md.
  household_segment is always derived from the final sampled aum_total using
  these bands, so the two fields can never disagree.
*/
export const SEGMENT_BANDS = {
  Emerging: { min: 0, max: 300_000 },
  Established: { min: 300_000, max: 750_000 },
  Affluent: { min: 750_000, max: 1_500_000 },
  HighNetWorth: { min: 1_500_000, max: 5_000_000 },
  UltraHighNetWorth: { min: 5_000_000, max: 15_000_000 },
} as const;

/*
  A three part mixture rather than one lognormal draw. A single lognormal
  centered in the 300 thousand to 1.5 million range essentially never
  reaches 15 million within a 400 household sample, so the tail would not
  exist in practice even though the shape asks for one. Each tier is still
  lognormal within its own band, which keeps every sub population realistic
  while guaranteeing the book actually has a long, thinning tail.
*/
export const AUM_TIERS = [
  { weight: 0.85, mu: Math.log(450_000), sigma: 0.55, min: 40_000, max: 1_500_000 },
  { weight: 0.12, mu: Math.log(2_400_000), sigma: 0.25, min: 1_500_000, max: 5_000_000 },
  { weight: 0.03, mu: Math.log(8_000_000), sigma: 0.3, min: 5_000_000, max: 15_000_000 },
] as const;

export const TIMELINE_MONTHS = 24;

/*
  The roughly five percent of each cohort that deliberately breaks one of
  the documented correlation rules, per docs/correlations.md. Applied
  independently per rule, not as a single blanket exception flag.
*/
export const EXCEPTION_RATE = 0.05;
