import households from "@/data/generated/households.json";
import type { Household } from "@/data/types/household";

/*
  Read only access to the generated household dataset. Nothing here writes
  to src/data/generated. That directory is only ever produced by
  scripts/generateSyntheticData.ts through pnpm run seed.
*/
const allHouseholds = households as Household[];

export function getAll(): Household[] {
  return allHouseholds;
}

export function getById(householdId: string): Household | undefined {
  return allHouseholds.find((household) => household.household_id === householdId);
}

export function search(query: string): Household[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return allHouseholds;
  }
  return allHouseholds.filter(
    (household) =>
      household.household_display_name.toLowerCase().includes(normalized) ||
      household.household_id.toLowerCase().includes(normalized),
  );
}

export function filterBy(predicate: (household: Household) => boolean): Household[] {
  return allHouseholds.filter(predicate);
}

export function listByCohort(cohortId: string): Household[] {
  return allHouseholds.filter((household) => household.cohort_id === cohortId);
}
