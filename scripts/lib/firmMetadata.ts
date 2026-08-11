import { FIRM_NAME, PRIMARY_ADVISOR_ID } from "./constants";
import { REFERENCE_DATE, toIsoDate } from "./dateUtils";
import { roundTo } from "./prng";
import type { Household } from "@/data/types/household";

export interface FirmMetadata {
  advisor: {
    advisor_id: string;
    display_name: string;
    title: string;
    firm_name: string;
  };
  generated_at: string;
  seed_used: string;
  dataset_version: string;
  total_households: number;
  total_aum: number;
  average_aum: number;
  cohort_counts: Record<string, number>;
  segment_counts: Record<string, number>;
  demo_scenario_count: number;
}

export function buildFirmMetadata(households: readonly Household[], seedUsed: string): FirmMetadata {
  const totalAum = households.reduce((sum, h) => sum + h.aum_total, 0);

  const cohortCounts: Record<string, number> = {};
  const segmentCounts: Record<string, number> = {};
  let demoScenarioCount = 0;

  for (const household of households) {
    cohortCounts[household.cohort_id] = (cohortCounts[household.cohort_id] ?? 0) + 1;
    segmentCounts[household.household_segment] = (segmentCounts[household.household_segment] ?? 0) + 1;
    if (household.demo_scenario_tag) {
      demoScenarioCount += 1;
    }
  }

  return {
    advisor: {
      advisor_id: PRIMARY_ADVISOR_ID,
      display_name: "Alex Morgan",
      title: "Financial Advisor",
      firm_name: FIRM_NAME,
    },
    generated_at: toIsoDate(REFERENCE_DATE),
    seed_used: seedUsed,
    dataset_version: "1.0.0",
    total_households: households.length,
    total_aum: roundTo(totalAum, 2),
    average_aum: roundTo(totalAum / Math.max(1, households.length), 2),
    cohort_counts: cohortCounts,
    segment_counts: segmentCounts,
    demo_scenario_count: demoScenarioCount,
  };
}
