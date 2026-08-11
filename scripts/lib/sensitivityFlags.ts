import type { EmploymentStatus, MaritalStatus, SensitivityFlag } from "@/data/types/household";

export interface SensitivityFlagInput {
  primaryClientAge: number;
  employmentStatusPrimary: EmploymentStatus;
  maritalStatus: MaritalStatus;
  dependentsCount: number;
  digitalEngagementScore: number;
  concentrationFlag: boolean;
  numberOfAccounts: number;
}

/*
  Computed from the household's own final field values rather than assigned
  at random, so the flags describe why this specific record deserves a
  second look rather than reading as boilerplate. GeographyProxy is the one
  standing exception, present on every household, since region is available
  to every model regardless of whether it is doing anything unusual in a
  given record.
*/
export function deriveSensitivityFlags(input: SensitivityFlagInput): SensitivityFlag[] {
  const flags: SensitivityFlag[] = ["GeographyProxy"];

  if (input.primaryClientAge >= 70 || input.primaryClientAge <= 32) {
    flags.push("AgeProxy");
  }

  if (input.employmentStatusPrimary === "Retired" || input.employmentStatusPrimary === "NotEmployed") {
    flags.push("EmploymentStatusProxy");
  }

  if (input.maritalStatus === "Widowed" || input.maritalStatus === "Divorced") {
    flags.push("MaritalStatusProxy");
  }

  if (input.dependentsCount >= 2) {
    flags.push("DependentsCountProxy");
  }

  if (input.digitalEngagementScore <= 20 || input.digitalEngagementScore >= 90) {
    flags.push("DigitalEngagementProxy");
  }

  if (input.concentrationFlag && input.numberOfAccounts <= 2) {
    flags.push("PortfolioConcentrationProxy");
  }

  return flags;
}
