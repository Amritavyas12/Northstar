import type { Household } from "@/data/types/household";
import type { TimelineEvent } from "@/data/types/timeline";
import { daysBeforeReference, MODEL_REFERENCE_DATE } from "@/models/shared/referenceDate";
import { roundTo } from "@/lib/formatters";

/*
  The what if simulator works on a clone of a household and a clone of its
  timeline. Nothing in this file writes back to the repositories, and
  applyScenario always returns new objects, so the underlying dataset is
  never mutated no matter how far a scenario is dragged.

  Two of the asset movement features are read from the timeline rather
  than from a household field (recent outflow ratio over 90 days, and
  whether a liquidation happened in the last 30 days). A simulator that
  only edited household fields would leave those two features frozen, so
  the withdrawal and deposit controls synthesize timeline events on the
  working copy and then recompute the household aggregates that depend on
  them. That keeps the working household and working timeline telling the
  same story, the same invariant the seed script maintains.
*/

export interface ScenarioInputs {
  recentWithdrawals30Day: number;
  recentWithdrawals90Day: number;
  cashBalance: number;
  daysSinceLastMeeting: number;
  retirementOffsetMonths: number;
  externalAssetsEstimate: number;
  serviceIssues90Days: number;
  portfolioDriftPercent: number;
  largeDeposits30Day: number;
  rolloverOpportunity: boolean;
}

export interface WorkingCopy {
  household: Household;
  timeline: TimelineEvent[];
}

function isOutflowEvent(event: TimelineEvent): boolean {
  if (event.type === "large_transaction") return event.direction === "Outflow";
  if (event.type === "withdrawal") return !event.is_rmd;
  return false;
}

function outflowAmountWithin(timeline: readonly TimelineEvent[], days: number): number {
  let total = 0;
  for (const event of timeline) {
    if (!isOutflowEvent(event)) continue;
    const daysAgo = daysBeforeReference(event.event_date);
    if (daysAgo < 0 || daysAgo > days) continue;
    if (event.type === "large_transaction" || event.type === "withdrawal") {
      total += event.amount;
    }
  }
  return total;
}

function depositAmountWithin(timeline: readonly TimelineEvent[], days: number): number {
  let total = 0;
  for (const event of timeline) {
    if (event.type !== "deposit") continue;
    const daysAgo = daysBeforeReference(event.event_date);
    if (daysAgo < 0 || daysAgo > days) continue;
    total += event.amount;
  }
  return total;
}

/*
  Reads the scenario controls back off a real household and its timeline,
  so the simulator can open on values that already match what the advisor
  would see elsewhere in the product. A retirement offset below zero means
  the household has already retired.
*/
export function deriveScenarioInputs(household: Household, timeline: readonly TimelineEvent[]): ScenarioInputs {
  return {
    recentWithdrawals30Day: roundTo(outflowAmountWithin(timeline, 30), 2),
    recentWithdrawals90Day: roundTo(outflowAmountWithin(timeline, 90), 2),
    cashBalance: household.held_away_cash_estimate,
    daysSinceLastMeeting: household.days_since_last_meeting,
    retirementOffsetMonths:
      household.retirement_status === "Retired" || household.months_to_retirement_estimate === null
        ? -1
        : household.months_to_retirement_estimate,
    externalAssetsEstimate:
      household.held_away_401k_estimate + household.held_away_ira_estimate + household.held_away_brokerage_estimate,
    serviceIssues90Days: household.service_tickets_last_90_days_count,
    portfolioDriftPercent: household.largest_position_percent_of_portfolio,
    largeDeposits30Day: roundTo(depositAmountWithin(timeline, 30), 2),
    rolloverOpportunity: household.job_change_recent_flag,
  };
}

function eventDateDaysAgo(days: number): string {
  return new Date(MODEL_REFERENCE_DATE.getTime() - days * 86_400_000).toISOString().slice(0, 10);
}

function buildOutflowEvent(householdId: string, suffix: string, amount: number, daysAgo: number): TimelineEvent {
  return {
    event_id: `${householdId}_scenario_${suffix}`,
    household_id: householdId,
    event_date: eventDateDaysAgo(daysAgo),
    type: "large_transaction",
    amount: roundTo(amount, 2),
    direction: "Outflow",
    transaction_category: "Simulated withdrawal",
  };
}

function buildDepositEvent(householdId: string, amount: number, daysAgo: number): TimelineEvent {
  return {
    event_id: `${householdId}_scenario_deposit`,
    household_id: householdId,
    event_date: eventDateDaysAgo(daysAgo),
    type: "deposit",
    amount: roundTo(amount, 2),
    destination_account_type: "TaxableIndividual",
  };
}

function largeTransactionsWithin(timeline: readonly TimelineEvent[], days: number): number {
  return timeline.filter((event) => {
    if (event.type !== "large_transaction") return false;
    const daysAgo = daysBeforeReference(event.event_date);
    return daysAgo >= 0 && daysAgo <= days;
  }).length;
}

function daysSinceLastLargeTransaction(timeline: readonly TimelineEvent[]): number | null {
  let best: number | null = null;
  for (const event of timeline) {
    if (event.type !== "large_transaction") continue;
    const daysAgo = daysBeforeReference(event.event_date);
    if (daysAgo < 0) continue;
    if (best === null || daysAgo < best) best = daysAgo;
  }
  return best;
}

/*
  Builds the working copy. Any control still sitting at its baseline value
  leaves the corresponding part of the record untouched, which is what
  makes Reset an exact round trip rather than an approximate one.
*/
export function applyScenario(
  baselineHousehold: Household,
  baselineTimeline: readonly TimelineEvent[],
  inputs: ScenarioInputs,
): WorkingCopy {
  const baseline = deriveScenarioInputs(baselineHousehold, baselineTimeline);
  const householdId = baselineHousehold.household_id;

  const withdrawalsChanged =
    inputs.recentWithdrawals30Day !== baseline.recentWithdrawals30Day ||
    inputs.recentWithdrawals90Day !== baseline.recentWithdrawals90Day;
  const depositsChanged = inputs.largeDeposits30Day !== baseline.largeDeposits30Day;

  let timeline: TimelineEvent[] = [...baselineTimeline];

  if (withdrawalsChanged) {
    timeline = timeline.filter((event) => {
      if (!isOutflowEvent(event)) return true;
      const daysAgo = daysBeforeReference(event.event_date);
      return daysAgo < 0 || daysAgo > 90;
    });
    if (inputs.recentWithdrawals30Day > 0) {
      timeline.push(buildOutflowEvent(householdId, "withdrawal_30", inputs.recentWithdrawals30Day, 15));
    }
    const between30And90 = Math.max(0, inputs.recentWithdrawals90Day - inputs.recentWithdrawals30Day);
    if (between30And90 > 0) {
      timeline.push(buildOutflowEvent(householdId, "withdrawal_90", between30And90, 60));
    }
  }

  if (depositsChanged) {
    timeline = timeline.filter((event) => {
      if (event.type !== "deposit") return true;
      const daysAgo = daysBeforeReference(event.event_date);
      return daysAgo < 0 || daysAgo > 30;
    });
    if (inputs.largeDeposits30Day > 0) {
      timeline.push(buildDepositEvent(householdId, inputs.largeDeposits30Day, 10));
    }
  }

  if (withdrawalsChanged || depositsChanged) {
    timeline.sort((a, b) => {
      const dateCompare = a.event_date.localeCompare(b.event_date);
      return dateCompare !== 0 ? dateCompare : a.event_id.localeCompare(b.event_id);
    });
  }

  const externalTotal = Math.max(0, inputs.externalAssetsEstimate);
  const baselineExternalTotal = baseline.externalAssetsEstimate;
  let held401k = baselineHousehold.held_away_401k_estimate;
  let heldIra = baselineHousehold.held_away_ira_estimate;
  let heldBrokerage = baselineHousehold.held_away_brokerage_estimate;
  if (externalTotal !== baselineExternalTotal) {
    if (baselineExternalTotal > 0) {
      held401k = roundTo(externalTotal * (baselineHousehold.held_away_401k_estimate / baselineExternalTotal), 2);
      heldIra = roundTo(externalTotal * (baselineHousehold.held_away_ira_estimate / baselineExternalTotal), 2);
      heldBrokerage = roundTo(externalTotal - held401k - heldIra, 2);
    } else {
      held401k = roundTo(externalTotal * 0.6, 2);
      heldIra = roundTo(externalTotal * 0.3, 2);
      heldBrokerage = roundTo(externalTotal - held401k - heldIra, 2);
    }
  }

  const netFlowAdjustment =
    baseline.recentWithdrawals90Day -
    inputs.recentWithdrawals90Day +
    (inputs.largeDeposits30Day - baseline.largeDeposits30Day);

  const alreadyRetired = inputs.retirementOffsetMonths < 0;

  const household: Household = {
    ...baselineHousehold,

    held_away_cash_estimate: Math.max(0, inputs.cashBalance),
    held_away_401k_estimate: held401k,
    held_away_ira_estimate: heldIra,
    held_away_brokerage_estimate: heldBrokerage,

    days_since_last_meeting: inputs.daysSinceLastMeeting,
    days_since_last_contact_any_channel: Math.min(
      baselineHousehold.days_since_last_contact_any_channel,
      inputs.daysSinceLastMeeting,
    ),

    retirement_status: alreadyRetired
      ? "Retired"
      : baselineHousehold.retirement_status === "Retired"
        ? "NotRetired"
        : baselineHousehold.retirement_status,
    months_to_retirement_estimate: alreadyRetired ? null : inputs.retirementOffsetMonths,

    service_tickets_last_90_days_count: inputs.serviceIssues90Days,
    open_service_tickets_last_90_days_count: Math.min(
      baselineHousehold.open_service_tickets_last_90_days_count,
      inputs.serviceIssues90Days,
    ),

    largest_position_percent_of_portfolio: inputs.portfolioDriftPercent,
    concentration_flag: inputs.portfolioDriftPercent > 25,

    job_change_recent_flag: inputs.rolloverOpportunity,
    life_event_recent_flag: inputs.rolloverOpportunity || baselineHousehold.life_event_recent_flag,

    net_flows_ytd_amount: roundTo(baselineHousehold.net_flows_ytd_amount + netFlowAdjustment, 2),

    large_transactions_last_180_days_count:
      withdrawalsChanged || depositsChanged
        ? largeTransactionsWithin(timeline, 180)
        : baselineHousehold.large_transactions_last_180_days_count,
    days_since_last_large_transaction:
      withdrawalsChanged || depositsChanged
        ? daysSinceLastLargeTransaction(timeline)
        : baselineHousehold.days_since_last_large_transaction,
  };

  return { household, timeline };
}
