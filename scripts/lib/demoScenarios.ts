import { roundTo, type Rng } from "./prng";
import { buildHousehold, type BuiltHousehold } from "./householdBuilder";
import { deriveAggregatesFromTimeline } from "./aggregates";
import { REFERENCE_DATE, toIsoDate } from "./dateUtils";
import type { Household } from "@/data/types/household";
import type { TimelineEvent } from "@/data/types/timeline";

/*
  One demo household per cohort, so the demo scenario selector can show a
  clean, recognizable example of every pattern described in
  docs/cohorts.md. Five are the households named in the master prompt. The
  remaining three are additional, deliberately interesting cases: a clean
  healthy engaged flagship, a quiet loyal household that exercises the rule
  5 sentiment exception on purpose so the exception is visible in the demo
  data rather than only in documentation, and a very new relationship.

  Every demo household pins its own age, tenure, and exception flags rather
  than leaving them to chance, so the same seed always produces the exact
  scenario intended and a different seed used for stress testing cannot
  accidentally break a guided demo.
*/

/*
  Robert and Susan Williams need a recent liquidation, an elevated
  withdrawal pattern, and a real gap since the last meeting layered on top
  of the approaching retirement narrative, so their household reads as a
  compound case: a client near retirement who just moved a meaningful sum
  and has not been reached in a while. The base pipeline already produces
  a coherent approaching retirement household. This function adds the
  liquidation and the meeting gap on top, then rederives every aggregate
  field from the combined timeline so the household record and the
  timeline never disagree.
*/
function applyLiquidationAndMeetingGapNarrative(built: BuiltHousehold, tenureMonths: number): BuiltHousehold {
  const householdId = built.household.household_id;

  const liquidationDate = new Date(REFERENCE_DATE.getTime() - 18 * 86_400_000);
  const liquidationEvent: TimelineEvent = {
    event_id: `${householdId}_evt_liquidation`,
    household_id: householdId,
    event_date: toIsoDate(liquidationDate),
    type: "large_transaction",
    amount: roundTo(built.household.aum_total * 0.18, 2),
    direction: "Outflow",
    transaction_category: "Liquidation",
  };

  const withdrawalDate = new Date(REFERENCE_DATE.getTime() - 26 * 86_400_000);
  const withdrawalEvent: TimelineEvent = {
    event_id: `${householdId}_evt_withdrawal_recent`,
    household_id: householdId,
    event_date: toIsoDate(withdrawalDate),
    type: "withdrawal",
    amount: roundTo(built.household.aum_total * 0.07, 2),
    reason_category: "Large distribution request",
    is_rmd: false,
  };

  const engagementGapCutoff = new Date(REFERENCE_DATE.getTime() - 160 * 86_400_000);
  const withoutRecentMeetings = built.timeline.filter(
    (event) =>
      !(event.type === "advisor_meeting" && new Date(`${event.event_date}T00:00:00.000Z`).getTime() > engagementGapCutoff.getTime()),
  );

  const timeline = [...withoutRecentMeetings, liquidationEvent, withdrawalEvent].sort((a, b) => {
    const dateCompare = a.event_date.localeCompare(b.event_date);
    return dateCompare !== 0 ? dateCompare : a.event_id.localeCompare(b.event_id);
  });

  const aggregates = deriveAggregatesFromTimeline(timeline, tenureMonths);

  const household: Household = {
    ...built.household,
    days_since_last_meeting: aggregates.daysSinceLastMeeting,
    meetings_last_12_months_count: aggregates.meetingsLast12MonthsCount,
    days_since_last_contact_any_channel: aggregates.daysSinceLastContactAnyChannel,
    large_transactions_last_180_days_count: aggregates.largeTransactionsLast180DaysCount,
    days_since_last_large_transaction: aggregates.daysSinceLastLargeTransaction,
    net_flows_ytd_amount: aggregates.netFlowsYtdAmount,
  };

  return { household, timeline };
}

/*
  Michael and Jennifer Patel are the named example for the held away
  rollover opportunity cohort. The base pipeline draws their held away
  balance from the same random range every household in that cohort uses,
  which is not always a standout figure. Since this specific household is
  the one a stakeholder demo points at when explaining the planning
  opportunity model, its held away ratio and planning goals gap are pinned
  to a clearly elevated level rather than left to the draw.
*/
function pinHeldAwayRolloverNarrative(built: BuiltHousehold): BuiltHousehold {
  const combinedTarget = built.household.aum_total * 0.72;
  const household: Household = {
    ...built.household,
    held_away_401k_estimate: roundTo(combinedTarget * 0.7, 2),
    held_away_ira_estimate: roundTo(combinedTarget * 0.3, 2),
    planning_goals_count: 4,
    planning_goals_with_plan_count: 1,
  };
  return { household, timeline: built.timeline };
}

export function generateDemoScenarios(rng: Rng): BuiltHousehold[] {
  return [
    applyLiquidationAndMeetingGapNarrative(
      buildHousehold(
        rng,
        "approaching_retirement",
        {
          householdId: "hh_demo_williams",
          demoScenarioTag: "demoApproachingRetirement",
          forcedPrimaryName: { firstName: "Robert", lastName: "Williams" },
          forcedSecondaryName: { firstName: "Susan", lastName: "Williams" },
        },
        {
          primaryClientAge: 59,
          tenureMonths: 84,
          forceMaritalStatus: "Married",
          forceAlreadyRolledOverException: false,
        },
      ),
      84,
    ),

    pinHeldAwayRolloverNarrative(
      buildHousehold(
        rng,
        "held_away_rollover",
        {
          householdId: "hh_demo_patel",
          demoScenarioTag: "demoHeldAwayRollover",
          forcedPrimaryName: { firstName: "Michael", lastName: "Patel" },
          forcedSecondaryName: { firstName: "Jennifer", lastName: "Patel" },
        },
        {
          primaryClientAge: 47,
          tenureMonths: 60,
          forceMaritalStatus: "Married",
          forceRolloverActedOnException: false,
        },
      ),
    ),

    buildHousehold(
      rng,
      "elevated_asset_movement",
      {
        householdId: "hh_demo_chen",
        demoScenarioTag: "demoElevatedAssetMovement",
        forcedPrimaryName: { firstName: "David", lastName: "Chen" },
      },
      {
        primaryClientAge: 51,
        tenureMonths: 70,
        forceMaritalStatus: "Single",
        forceBenignOutflowException: false,
      },
    ),

    buildHousehold(
      rng,
      "service_friction",
      {
        householdId: "hh_demo_rodriguez",
        demoScenarioTag: "demoServiceFriction",
        forcedPrimaryName: { firstName: "Maria", lastName: "Rodriguez" },
      },
      {
        primaryClientAge: 44,
        tenureMonths: 48,
        forceMaritalStatus: "Divorced",
        forceServiceFrictionFastResolutionException: false,
      },
    ),

    buildHousehold(
      rng,
      "active_rmd",
      {
        householdId: "hh_demo_miller",
        demoScenarioTag: "demoActiveRmd",
        forcedPrimaryName: { firstName: "John", lastName: "Miller" },
      },
      {
        primaryClientAge: 76,
        tenureMonths: 140,
        forceMaritalStatus: "Widowed",
        forceLargeRmdException: false,
      },
    ),

    buildHousehold(
      rng,
      "healthy_engaged",
      {
        householdId: "hh_demo_nguyen",
        demoScenarioTag: "demoHealthyEngaged",
        forcedPrimaryName: { firstName: "Karen", lastName: "Nguyen" },
        forcedSecondaryName: { firstName: "Thomas", lastName: "Nguyen" },
      },
      {
        primaryClientAge: 52,
        tenureMonths: 110,
        forceMaritalStatus: "Married",
      },
    ),

    buildHousehold(
      rng,
      "quiet_loyal",
      {
        householdId: "hh_demo_alvarado",
        demoScenarioTag: "demoQuietLoyalWithSentimentException",
        forcedPrimaryName: { firstName: "Dorothy", lastName: "Alvarado" },
      },
      {
        primaryClientAge: 74,
        tenureMonths: 210,
        forceMaritalStatus: "Widowed",
        forceQuietLoyalSentimentException: true,
      },
    ),

    buildHousehold(
      rng,
      "new_relationship",
      {
        householdId: "hh_demo_anand",
        demoScenarioTag: "demoNewRelationship",
        forcedPrimaryName: { firstName: "Priya", lastName: "Anand" },
      },
      {
        primaryClientAge: 34,
        tenureMonths: 4,
        forceMaritalStatus: "Single",
      },
    ),
  ];
}
