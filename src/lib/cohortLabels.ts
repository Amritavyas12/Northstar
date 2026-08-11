/*
  Human readable labels for the cohort_id values that live on each
  household record. Mirrors the naming in docs/cohorts.md. A cohort_id
  that is not in this map, which should not happen with the current
  generator, falls back to the raw id rather than throwing.
*/
export const COHORT_LABELS: Record<string, string> = {
  healthy_engaged: "Healthy engaged",
  quiet_loyal: "Quiet loyal",
  approaching_retirement: "Approaching retirement",
  active_rmd: "Active RMD",
  service_friction: "Service friction",
  elevated_asset_movement: "Elevated asset movement",
  held_away_rollover: "Held away rollover",
  new_relationship: "New relationship",
};

export function getCohortLabel(cohortId: string): string {
  return COHORT_LABELS[cohortId] ?? cohortId;
}
