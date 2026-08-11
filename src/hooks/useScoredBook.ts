import { useMemo } from "react";
import { getAll as getAllHouseholds } from "@/data/access/householdRepository";
import { getAll as getAllTimelines } from "@/data/access/timelineRepository";
import { scoreHousehold } from "@/services/scoringService";
import type { Household } from "@/data/types/household";
import type { ScoredHousehold } from "@/data/types/scoring";

export interface BookRecord {
  household: Household;
  scored: ScoredHousehold;
}

/*
  Scores the entire book exactly once per mount. The empty dependency
  array is deliberate: the underlying data is a static import, so there is
  nothing to refetch, and every page that needs the full scored book reads
  it through this one hook rather than repeating the computation inline.
*/
export function useScoredBook(): BookRecord[] {
  return useMemo(() => {
    const households = getAllHouseholds();
    const timelines = getAllTimelines();
    const timelineByHousehold = new Map<string, typeof timelines>();
    for (const event of timelines) {
      const list = timelineByHousehold.get(event.household_id) ?? [];
      list.push(event);
      timelineByHousehold.set(event.household_id, list);
    }
    return households.map((household) => ({
      household,
      scored: scoreHousehold(household, timelineByHousehold.get(household.household_id) ?? []),
    }));
  }, []);
}
