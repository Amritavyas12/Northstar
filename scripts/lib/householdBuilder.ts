import { chance, clamp, randomFloat, randomInt, roundTo, type Rng } from "./prng";
import { PRIMARY_ADVISOR_ID, type CohortId } from "./constants";
import { generateDemographics, type Demographics } from "./demographics";
import { generateAccountProfile } from "./accounts";
import { generatePersonName, buildHouseholdDisplayName, buildSalutation } from "./namePool";
import { generateHouseholdTimeline } from "./timelineGenerator";
import { deriveAggregatesFromTimeline } from "./aggregates";
import { deriveSensitivityFlags } from "./sensitivityFlags";
import { REFERENCE_DATE, subtractMonths, toIsoDate } from "./dateUtils";
import type { Household, MaritalStatus } from "@/data/types/household";
import type { TimelineEvent } from "@/data/types/timeline";

const EXCEPTION_CHANCE = 0.05;

export interface BuiltHousehold {
  household: Household;
  timeline: TimelineEvent[];
}

/*
  A modeled estimate, not a verified figure. NotEmployed households with no
  employed secondary earner draw from a low, narrow band. Retired
  households draw from a pension and social security style band, with a
  small addition tied to total assets. Everyone else scales with total
  assets, since realized wealth and current earnings are correlated in a
  synthetic book even though they are not the same thing.
*/
function estimateAnnualIncome(rng: Rng, demographics: Demographics, aumTotal: number): number {
  const secondaryEarns =
    demographics.employmentStatusSecondary === "Employed" || demographics.employmentStatusSecondary === "SelfEmployed";

  if (demographics.employmentStatusPrimary === "NotEmployed" && !secondaryEarns) {
    return roundTo(randomFloat(rng, 20_000, 45_000), -2);
  }

  if (demographics.retirementStatus === "Retired") {
    return roundTo(randomFloat(rng, 40_000, 130_000) + aumTotal * randomFloat(rng, 0.01, 0.03), -2);
  }

  return roundTo(clamp(aumTotal * randomFloat(rng, 0.06, 0.16), 45_000, 850_000), -2);
}

function pickDigitalEngagementScore(rng: Rng, primaryClientAge: number): number {
  let score = randomInt(rng, 25, 90);
  if (primaryClientAge > 65) score -= randomInt(rng, 10, 30);
  if (primaryClientAge < 40) score += randomInt(rng, 0, 15);
  return clamp(Math.round(score), 2, 98);
}

function pickPlanningGoals(rng: Rng, cohortId: CohortId): { count: number; withPlanCount: number } {
  const count = randomInt(rng, 2, 5);
  if (cohortId === "approaching_retirement") {
    return { count, withPlanCount: randomInt(rng, 0, count - 1) };
  }
  if (cohortId === "new_relationship") {
    return { count, withPlanCount: randomInt(rng, 0, Math.max(1, Math.floor(count / 2))) };
  }
  if (cohortId === "healthy_engaged") {
    return { count, withPlanCount: chance(rng, 0.85) ? count : count - 1 };
  }
  const withPlanCount = randomInt(rng, Math.max(0, count - 2), count);
  return { count, withPlanCount };
}

export interface HouseholdIdentity {
  householdId: string;
  demoScenarioTag: string | null;
  forcedPrimaryName?: { firstName: string; lastName: string };
  forcedSecondaryName?: { firstName: string; lastName: string } | null;
}

export interface HouseholdOverrides {
  /* Allows demo scenarios to pin exact values on top of the normal pipeline. */
  primaryClientAge?: number;
  tenureMonths?: number;
  forceMaritalStatus?: MaritalStatus;
  forceAlreadyRolledOverException?: boolean;
  forceRolloverActedOnException?: boolean;
  forceServiceFrictionFastResolutionException?: boolean;
  forceBenignOutflowException?: boolean;
  forceLargeRmdException?: boolean;
  forceQuietLoyalSentimentException?: boolean;
  finalCohortIdOverride?: CohortId;
}

export function buildHousehold(
  rng: Rng,
  cohortId: CohortId,
  identity: HouseholdIdentity,
  overrides: HouseholdOverrides = {},
): BuiltHousehold {
  const demographics = generateDemographics(rng, cohortId);
  if (overrides.primaryClientAge !== undefined) {
    demographics.primaryClientAge = overrides.primaryClientAge;
  }
  if (overrides.tenureMonths !== undefined) {
    demographics.tenureMonths = overrides.tenureMonths;
  }
  if (overrides.forceMaritalStatus !== undefined) {
    demographics.maritalStatus = overrides.forceMaritalStatus;
    const impliesSecondary = overrides.forceMaritalStatus === "Married" || overrides.forceMaritalStatus === "Partnered";
    if (impliesSecondary) {
      demographics.secondaryClientAge =
        demographics.secondaryClientAge ?? clamp(demographics.primaryClientAge + randomInt(rng, -8, 8), 22, 95);
      demographics.employmentStatusSecondary = demographics.employmentStatusSecondary ?? "Employed";
    } else {
      demographics.secondaryClientAge = null;
      demographics.employmentStatusSecondary = null;
    }
  }

  const accountProfile = generateAccountProfile(rng, cohortId, demographics.primaryClientAge);

  const rmdEligible = demographics.primaryClientAge > 72 && !accountProfile.rothHeavyRmdException;
  const rmdEstimatedAnnualAmount = rmdEligible
    ? roundTo(accountProfile.aumTotal * randomFloat(rng, 0.036, 0.06), 2)
    : null;

  const alreadyRolledOverException =
    overrides.forceAlreadyRolledOverException ??
    (cohortId === "approaching_retirement" && demographics.tenureMonths >= 32 && chance(rng, EXCEPTION_CHANCE));
  if (alreadyRolledOverException) {
    accountProfile.heldAway401kEstimate = roundTo(accountProfile.aumTotal * randomFloat(rng, 0, 0.08), -2);
  }

  const rolloverActedOnException =
    overrides.forceRolloverActedOnException ?? (cohortId === "held_away_rollover" && chance(rng, EXCEPTION_CHANCE));

  const serviceFrictionFastResolutionException =
    overrides.forceServiceFrictionFastResolutionException ??
    (cohortId === "service_friction" && chance(rng, EXCEPTION_CHANCE));

  const benignOutflowException =
    overrides.forceBenignOutflowException ??
    (cohortId === "elevated_asset_movement" && chance(rng, EXCEPTION_CHANCE));

  const largeRmdException =
    overrides.forceLargeRmdException ?? (cohortId === "active_rmd" && chance(rng, EXCEPTION_CHANCE));

  const quietLoyalSentimentException =
    overrides.forceQuietLoyalSentimentException ?? (cohortId === "quiet_loyal" && chance(rng, EXCEPTION_CHANCE));

  const timeline = generateHouseholdTimeline(rng, {
    householdId: identity.householdId,
    cohortId,
    tenureMonths: demographics.tenureMonths,
    aumTotal: accountProfile.aumTotal,
    accountTypesHeld: accountProfile.accountTypesHeld,
    rmdEligible,
    rmdAnnualTarget: rmdEstimatedAnnualAmount ?? 0,
    alreadyRolledOverException,
    rolloverActedOnException,
    serviceFrictionFastResolutionException,
    benignOutflowException,
    largeRmdException,
    quietLoyalSentimentException,
  });

  const aggregates = deriveAggregatesFromTimeline(timeline, demographics.tenureMonths);

  const planningGoals = pickPlanningGoals(rng, cohortId);

  const digitalEngagementScore = pickDigitalEngagementScore(rng, demographics.primaryClientAge);
  const annualIncomeEstimate = estimateAnnualIncome(rng, demographics, accountProfile.aumTotal);

  const primaryName = identity.forcedPrimaryName ?? generatePersonName(rng);
  const hasSecondary = demographics.secondaryClientAge !== null;
  const secondaryName = hasSecondary ? identity.forcedSecondaryName ?? generatePersonName(rng) : null;

  const finalCohortId = overrides.finalCohortIdOverride ?? (rolloverActedOnException ? "healthy_engaged" : cohortId);

  const sensitivityFlags = deriveSensitivityFlags({
    primaryClientAge: demographics.primaryClientAge,
    employmentStatusPrimary: demographics.employmentStatusPrimary,
    maritalStatus: demographics.maritalStatus,
    dependentsCount: demographics.dependentsCount,
    digitalEngagementScore,
    concentrationFlag: accountProfile.concentrationFlag,
    numberOfAccounts: accountProfile.numberOfAccounts,
  });
  if (accountProfile.rothHeavyRmdException) {
    if (!sensitivityFlags.includes("AgeProxy")) sensitivityFlags.push("AgeProxy");
  }
  if (annualIncomeEstimate <= 40_000 || annualIncomeEstimate >= 500_000) {
    sensitivityFlags.push("IncomeProxy");
  }

  const household: Household = {
    household_id: identity.householdId,
    household_display_name: buildHouseholdDisplayName(primaryName, secondaryName),
    cohort_id: finalCohortId,

    primary_advisor_id: PRIMARY_ADVISOR_ID,
    household_segment: accountProfile.householdSegment,

    primary_client_age: demographics.primaryClientAge,
    secondary_client_age: demographics.secondaryClientAge,
    primary_client_gender_neutral_salutation: buildSalutation(primaryName.lastName),
    marital_status: demographics.maritalStatus,
    dependents_count: demographics.dependentsCount,

    employment_status_primary: demographics.employmentStatusPrimary,
    employment_status_secondary: demographics.employmentStatusSecondary,
    retirement_status: demographics.retirementStatus,
    planned_retirement_age: demographics.plannedRetirementAge,
    months_to_retirement_estimate: demographics.monthsToRetirementEstimate,
    annual_income_estimate: annualIncomeEstimate,

    region: demographics.region,
    onboarding_date: toIsoDate(subtractMonths(REFERENCE_DATE, demographics.tenureMonths)),
    tenure_months: demographics.tenureMonths,

    risk_tolerance: demographics.riskTolerance,

    aum_total: accountProfile.aumTotal,
    number_of_accounts: accountProfile.numberOfAccounts,
    account_types_held: accountProfile.accountTypesHeld,
    concentration_flag: accountProfile.concentrationFlag,
    largest_position_percent_of_portfolio: accountProfile.largestPositionPercentOfPortfolio,

    held_away_401k_estimate: accountProfile.heldAway401kEstimate,
    held_away_ira_estimate: accountProfile.heldAwayIraEstimate,
    held_away_brokerage_estimate: accountProfile.heldAwayBrokerageEstimate,
    held_away_cash_estimate: accountProfile.heldAwayCashEstimate,

    planning_goals_count: planningGoals.count,
    planning_goals_with_plan_count: planningGoals.withPlanCount,

    last_financial_review_date: aggregates.lastFinancialReviewDate,
    days_since_last_meeting: aggregates.daysSinceLastMeeting,
    meetings_last_12_months_count: aggregates.meetingsLast12MonthsCount,
    days_since_last_contact_any_channel: aggregates.daysSinceLastContactAnyChannel,

    open_service_tickets_last_90_days_count: aggregates.openServiceTicketsLast90DaysCount,
    service_tickets_last_90_days_count: aggregates.serviceTicketsLast90DaysCount,
    negative_sentiment_flag: aggregates.negativeSentimentFlag,

    net_flows_ytd_amount: aggregates.netFlowsYtdAmount,
    large_transactions_last_180_days_count: aggregates.largeTransactionsLast180DaysCount,
    days_since_last_large_transaction: aggregates.daysSinceLastLargeTransaction,

    rmd_status: rmdEligible,
    rmd_estimated_annual_amount: rmdEstimatedAnnualAmount,

    digital_engagement_score: digitalEngagementScore,
    job_change_recent_flag: aggregates.jobChangeRecentFlag,
    life_event_recent_flag: aggregates.lifeEventRecentFlag,

    sensitivity_flags: sensitivityFlags,
    demo_scenario_tag: identity.demoScenarioTag,
  };

  return { household, timeline };
}
