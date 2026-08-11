import { chance, randomInt, weightedPick, type Rng } from "./prng";
import type { CohortId } from "./constants";
import type {
  EmploymentStatus,
  MaritalStatus,
  Region,
  RetirementStatus,
  RiskTolerance,
} from "@/data/types/household";

export interface Demographics {
  primaryClientAge: number;
  secondaryClientAge: number | null;
  maritalStatus: MaritalStatus;
  dependentsCount: number;
  employmentStatusPrimary: EmploymentStatus;
  employmentStatusSecondary: EmploymentStatus | null;
  retirementStatus: RetirementStatus;
  plannedRetirementAge: number | null;
  monthsToRetirementEstimate: number | null;
  region: Region;
  tenureMonths: number;
  riskTolerance: RiskTolerance;
}

const REGIONS: readonly Region[] = ["Northeast", "Southeast", "Midwest", "Southwest", "West"];

function pickAge(rng: Rng, cohortId: CohortId): number {
  switch (cohortId) {
    case "active_rmd":
      return randomInt(rng, 73, 92);
    case "approaching_retirement":
      return randomInt(rng, 55, 65);
    case "held_away_rollover":
      return randomInt(rng, 32, 68);
    case "new_relationship":
      return randomInt(rng, 27, 78);
    default:
      return randomInt(rng, 30, 88);
  }
}

/*
  Retirement status is a function of age plus noise, not of cohort, so the
  same underlying pattern applies everywhere. A small share of households
  past 72 are still working, which is the exception behind correlation rule
  1: RMD status depends on age and account type, never on employment.
*/
function pickRetirementStatus(rng: Rng, age: number): RetirementStatus {
  if (age < 50) {
    return chance(rng, 0.02) ? "SemiRetired" : "NotRetired";
  }
  if (age < 60) {
    return weightedPick(rng, [
      { value: "NotRetired" as const, weight: 85 },
      { value: "SemiRetired" as const, weight: 10 },
      { value: "Retired" as const, weight: 5 },
    ]);
  }
  if (age < 68) {
    return weightedPick(rng, [
      { value: "NotRetired" as const, weight: 45 },
      { value: "SemiRetired" as const, weight: 25 },
      { value: "Retired" as const, weight: 30 },
    ]);
  }
  if (age <= 72) {
    return weightedPick(rng, [
      { value: "NotRetired" as const, weight: 20 },
      { value: "SemiRetired" as const, weight: 20 },
      { value: "Retired" as const, weight: 60 },
    ]);
  }
  return weightedPick(rng, [
    { value: "NotRetired" as const, weight: 10 },
    { value: "SemiRetired" as const, weight: 10 },
    { value: "Retired" as const, weight: 80 },
  ]);
}

function pickEmploymentStatus(rng: Rng, retirementStatus: RetirementStatus): EmploymentStatus {
  if (retirementStatus === "Retired") {
    return chance(rng, 0.05) ? "SelfEmployed" : "Retired";
  }
  if (retirementStatus === "SemiRetired") {
    return weightedPick(rng, [
      { value: "SelfEmployed" as const, weight: 50 },
      { value: "Employed" as const, weight: 35 },
      { value: "Retired" as const, weight: 15 },
    ]);
  }
  return weightedPick(rng, [
    { value: "Employed" as const, weight: 70 },
    { value: "SelfEmployed" as const, weight: 22 },
    { value: "NotEmployed" as const, weight: 8 },
  ]);
}

function pickMaritalStatus(rng: Rng): MaritalStatus {
  return weightedPick(rng, [
    { value: "Married" as const, weight: 55 },
    { value: "Single" as const, weight: 20 },
    { value: "Divorced" as const, weight: 15 },
    { value: "Widowed" as const, weight: 7 },
    { value: "Partnered" as const, weight: 3 },
  ]);
}

function pickSecondaryAge(rng: Rng, primaryAge: number): number {
  const spread = randomInt(rng, -8, 8);
  return Math.min(95, Math.max(22, primaryAge + spread));
}

function pickDependentsCount(rng: Rng, age: number): number {
  if (age < 55) {
    return weightedPick(rng, [
      { value: 0, weight: 30 },
      { value: 1, weight: 25 },
      { value: 2, weight: 30 },
      { value: 3, weight: 10 },
      { value: 4, weight: 5 },
    ]);
  }
  return weightedPick(rng, [
    { value: 0, weight: 70 },
    { value: 1, weight: 15 },
    { value: 2, weight: 10 },
    { value: 3, weight: 5 },
  ]);
}

function pickRiskTolerance(rng: Rng, age: number): RiskTolerance {
  if (age < 40) {
    return weightedPick(rng, [
      { value: "Conservative" as const, weight: 15 },
      { value: "Moderate" as const, weight: 40 },
      { value: "Aggressive" as const, weight: 45 },
    ]);
  }
  if (age < 65) {
    return weightedPick(rng, [
      { value: "Conservative" as const, weight: 28 },
      { value: "Moderate" as const, weight: 47 },
      { value: "Aggressive" as const, weight: 25 },
    ]);
  }
  return weightedPick(rng, [
    { value: "Conservative" as const, weight: 45 },
    { value: "Moderate" as const, weight: 42 },
    { value: "Aggressive" as const, weight: 13 },
  ]);
}

function pickTenureMonths(rng: Rng, cohortId: CohortId): number {
  if (cohortId === "new_relationship") {
    return randomInt(rng, 1, 17);
  }
  if (cohortId === "quiet_loyal") {
    return randomInt(rng, 96, 300);
  }
  return randomInt(rng, 18, 300);
}

export function generateDemographics(rng: Rng, cohortId: CohortId): Demographics {
  const primaryClientAge = pickAge(rng, cohortId);

  let retirementStatus = pickRetirementStatus(rng, primaryClientAge);
  if (cohortId === "approaching_retirement") {
    retirementStatus = "NotRetired";
  }

  let employmentStatusPrimary = pickEmploymentStatus(rng, retirementStatus);
  if (cohortId === "approaching_retirement") {
    employmentStatusPrimary = "Employed";
  }

  const maritalStatus = pickMaritalStatus(rng);
  const hasSecondary = maritalStatus === "Married" || maritalStatus === "Partnered";
  const secondaryClientAge = hasSecondary ? pickSecondaryAge(rng, primaryClientAge) : null;
  const employmentStatusSecondary = hasSecondary
    ? pickEmploymentStatus(rng, pickRetirementStatus(rng, secondaryClientAge ?? primaryClientAge))
    : null;

  const tenureMonths = pickTenureMonths(rng, cohortId);
  const goalsNotYetDiscussed = cohortId === "new_relationship" && chance(rng, 0.15);

  let plannedRetirementAge: number | null = null;
  let monthsToRetirementEstimate: number | null = null;

  if (!goalsNotYetDiscussed) {
    if (retirementStatus === "Retired") {
      plannedRetirementAge = Math.max(50, primaryClientAge - randomInt(rng, 0, 15));
      monthsToRetirementEstimate = null;
    } else if (retirementStatus === "SemiRetired") {
      plannedRetirementAge = primaryClientAge + randomInt(rng, 0, 3);
      monthsToRetirementEstimate = randomInt(rng, 0, 36);
    } else if (cohortId === "approaching_retirement") {
      plannedRetirementAge = primaryClientAge + randomInt(rng, 0, 2);
      monthsToRetirementEstimate = Math.max(0, (plannedRetirementAge - primaryClientAge) * 12 + randomInt(rng, 0, 6));
    } else {
      plannedRetirementAge = randomInt(rng, Math.max(primaryClientAge + 1, 60), 70);
      monthsToRetirementEstimate = Math.max(0, (plannedRetirementAge - primaryClientAge) * 12 + randomInt(rng, -6, 11));
    }
  }

  return {
    primaryClientAge,
    secondaryClientAge,
    maritalStatus,
    dependentsCount: pickDependentsCount(rng, primaryClientAge),
    employmentStatusPrimary,
    employmentStatusSecondary,
    retirementStatus,
    plannedRetirementAge,
    monthsToRetirementEstimate,
    region: REGIONS[randomInt(rng, 0, REGIONS.length - 1)],
    tenureMonths,
    riskTolerance: pickRiskTolerance(rng, primaryClientAge),
  };
}
