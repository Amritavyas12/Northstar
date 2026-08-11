import { describe, expect, it } from "vitest";
import { getAll as getAllHouseholds, getById } from "@/data/access/householdRepository";
import { filterBy as filterTimeline } from "@/data/access/timelineRepository";
import { applyScenario, deriveScenarioInputs } from "@/lib/scenario";
import { scoreHousehold } from "@/services/scoringService";

function loadHousehold(householdId: string) {
  const household = getById(householdId);
  if (!household) throw new Error(`Household ${householdId} not found`);
  const timeline = filterTimeline((event) => event.household_id === householdId);
  return { household, timeline };
}

const WILLIAMS_ID = "hh_demo_williams";

describe("scenario round trip", () => {
  it("reproduces the baseline household field for field when the controls are untouched", () => {
    const { household, timeline } = loadHousehold(WILLIAMS_ID);
    const inputs = deriveScenarioInputs(household, timeline);
    const working = applyScenario(household, timeline, inputs);
    expect(working.household).toEqual(household);
  });

  it("reproduces the baseline timeline when the controls are untouched", () => {
    const { household, timeline } = loadHousehold(WILLIAMS_ID);
    const inputs = deriveScenarioInputs(household, timeline);
    const working = applyScenario(household, timeline, inputs);
    expect(working.timeline).toEqual(timeline);
  });

  it("reproduces the baseline scores exactly when the controls are untouched", () => {
    const { household, timeline } = loadHousehold(WILLIAMS_ID);
    const baselineScores = scoreHousehold(household, timeline);
    const working = applyScenario(household, timeline, deriveScenarioInputs(household, timeline));
    const workingScores = scoreHousehold(working.household, working.timeline);

    expect(workingScores.asset_movement.score).toBe(baselineScores.asset_movement.score);
    expect(workingScores.engagement_priority.score).toBe(baselineScores.engagement_priority.score);
    expect(workingScores.planning_opportunity.score).toBe(baselineScores.planning_opportunity.score);
    expect(workingScores.overall_priority_score).toBe(baselineScores.overall_priority_score);
  });

  it("round trips for every demo scenario household, not just Williams", () => {
    const demoHouseholds = getAllHouseholds().filter((h) => h.demo_scenario_tag !== null);
    expect(demoHouseholds.length).toBeGreaterThan(0);
    for (const household of demoHouseholds) {
      const timeline = filterTimeline((event) => event.household_id === household.household_id);
      const working = applyScenario(household, timeline, deriveScenarioInputs(household, timeline));
      expect(working.household, household.household_id).toEqual(household);
      expect(working.timeline, household.household_id).toEqual(timeline);
    }
  });

  it("never mutates the household or timeline it was given", () => {
    const { household, timeline } = loadHousehold(WILLIAMS_ID);
    const householdSnapshot = JSON.stringify(household);
    const timelineSnapshot = JSON.stringify(timeline);

    applyScenario(household, timeline, {
      ...deriveScenarioInputs(household, timeline),
      recentWithdrawals30Day: 900_000,
      daysSinceLastMeeting: 364,
      serviceIssues90Days: 6,
      rolloverOpportunity: true,
    });

    expect(JSON.stringify(household)).toBe(householdSnapshot);
    expect(JSON.stringify(timeline)).toBe(timelineSnapshot);
  });
});

describe("scenario controls move the scores they should", () => {
  it("raises the asset movement score as recent withdrawals increase", () => {
    const { household, timeline } = loadHousehold("hh_demo_nguyen");
    const baselineInputs = deriveScenarioInputs(household, timeline);

    const low = applyScenario(household, timeline, { ...baselineInputs, recentWithdrawals30Day: 0, recentWithdrawals90Day: 0 });
    const high = applyScenario(household, timeline, {
      ...baselineInputs,
      recentWithdrawals30Day: household.aum_total * 0.2,
      recentWithdrawals90Day: household.aum_total * 0.3,
    });

    const lowScore = scoreHousehold(low.household, low.timeline).asset_movement.score;
    const highScore = scoreHousehold(high.household, high.timeline).asset_movement.score;
    expect(highScore).toBeGreaterThan(lowScore);
  });

  it("names elevated withdrawals among the top factors once withdrawals are high", () => {
    const { household, timeline } = loadHousehold("hh_demo_nguyen");
    const baselineInputs = deriveScenarioInputs(household, timeline);
    const high = applyScenario(household, timeline, {
      ...baselineInputs,
      recentWithdrawals30Day: household.aum_total * 0.2,
      recentWithdrawals90Day: household.aum_total * 0.3,
    });
    const scored = scoreHousehold(high.household, high.timeline);
    const factorNames = scored.explanations.asset_movement.top_factors.map((factor) => factor.feature_name);
    expect(factorNames).toContain("recentOutflowRatio");
  });

  it("raises the planning opportunity score as the retirement date moves closer", () => {
    const { household, timeline } = loadHousehold(WILLIAMS_ID);
    const baselineInputs = deriveScenarioInputs(household, timeline);

    const far = applyScenario(household, timeline, { ...baselineInputs, retirementOffsetMonths: 60 });
    const near = applyScenario(household, timeline, { ...baselineInputs, retirementOffsetMonths: 14 });

    const farScore = scoreHousehold(far.household, far.timeline).planning_opportunity.score;
    const nearScored = scoreHousehold(near.household, near.timeline);

    expect(nearScored.planning_opportunity.score).toBeGreaterThan(farScore);
    const factorNames = nearScored.explanations.planning_opportunity.top_factors.map((factor) => factor.feature_name);
    expect(factorNames).toContain("retirementProximity");
  });

  it("raises the engagement priority score as the meeting gap widens", () => {
    const { household, timeline } = loadHousehold(WILLIAMS_ID);
    const baselineInputs = deriveScenarioInputs(household, timeline);

    const recent = applyScenario(household, timeline, { ...baselineInputs, daysSinceLastMeeting: 5 });
    const stale = applyScenario(household, timeline, { ...baselineInputs, daysSinceLastMeeting: 360 });

    expect(scoreHousehold(stale.household, stale.timeline).engagement_priority.score).toBeGreaterThan(
      scoreHousehold(recent.household, recent.timeline).engagement_priority.score,
    );
  });

  it("raises the planning opportunity score when the rollover opportunity toggle is switched on", () => {
    const { household, timeline } = loadHousehold(WILLIAMS_ID);
    const baselineInputs = deriveScenarioInputs(household, timeline);

    const off = applyScenario(household, timeline, { ...baselineInputs, rolloverOpportunity: false });
    const on = applyScenario(household, timeline, { ...baselineInputs, rolloverOpportunity: true });

    expect(scoreHousehold(on.household, on.timeline).planning_opportunity.score).toBeGreaterThan(
      scoreHousehold(off.household, off.timeline).planning_opportunity.score,
    );
  });
});
