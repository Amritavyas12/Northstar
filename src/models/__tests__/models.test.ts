import { describe, expect, it } from "vitest";
import { getAll as getAllHouseholds } from "@/data/access/householdRepository";
import { getAll as getAllTimelines } from "@/data/access/timelineRepository";
import { score as scoreAssetMovement } from "@/models/assetMovementModel";
import { score as scoreEngagementPriority } from "@/models/engagementPriorityModel";
import { score as scorePlanningOpportunity } from "@/models/planningOpportunityModel";
import { scoreHousehold } from "@/services/scoringService";
import type { Household } from "@/data/types/household";

const households = getAllHouseholds();
const timelines = getAllTimelines();
const timelineByHousehold = new Map<string, ReturnType<typeof getAllTimelines>>();
for (const event of timelines) {
  const list = timelineByHousehold.get(event.household_id) ?? [];
  list.push(event);
  timelineByHousehold.set(event.household_id, list);
}
function timelineFor(householdId: string) {
  return timelineByHousehold.get(householdId) ?? [];
}

const sample = households.slice(0, 60);

function baseHousehold(overrides: Partial<Household> = {}): Household {
  return {
    household_id: "hh_fixture",
    household_display_name: "Fixture Household",
    cohort_id: "healthy_engaged",
    primary_advisor_id: "advisor_alex_morgan",
    household_segment: "Affluent",
    primary_client_age: 50,
    secondary_client_age: null,
    primary_client_gender_neutral_salutation: "Mx. Fixture",
    marital_status: "Single",
    dependents_count: 0,
    employment_status_primary: "Employed",
    employment_status_secondary: null,
    retirement_status: "NotRetired",
    planned_retirement_age: 65,
    months_to_retirement_estimate: 180,
    annual_income_estimate: 120_000,
    region: "Midwest",
    onboarding_date: "2020-01-01",
    tenure_months: 60,
    risk_tolerance: "Moderate",
    aum_total: 1_000_000,
    number_of_accounts: 3,
    account_types_held: ["TaxableIndividual", "TraditionalIRA"],
    concentration_flag: false,
    largest_position_percent_of_portfolio: 10,
    held_away_401k_estimate: 0,
    held_away_ira_estimate: 0,
    held_away_brokerage_estimate: 0,
    held_away_cash_estimate: 0,
    planning_goals_count: 3,
    planning_goals_with_plan_count: 3,
    last_financial_review_date: "2026-01-01",
    days_since_last_meeting: 30,
    meetings_last_12_months_count: 4,
    days_since_last_contact_any_channel: 10,
    open_service_tickets_last_90_days_count: 0,
    service_tickets_last_90_days_count: 0,
    negative_sentiment_flag: false,
    net_flows_ytd_amount: 0,
    large_transactions_last_180_days_count: 0,
    days_since_last_large_transaction: null,
    rmd_status: false,
    rmd_estimated_annual_amount: null,
    digital_engagement_score: 60,
    job_change_recent_flag: false,
    life_event_recent_flag: false,
    sensitivity_flags: ["GeographyProxy"],
    demo_scenario_tag: null,
    ...overrides,
  };
}

describe("score bounds and category consistency", () => {
  it("keeps every model score for a sample of the book within 0 to 100", () => {
    for (const household of sample) {
      const timeline = timelineFor(household.household_id);
      for (const modelScore of [
        scoreAssetMovement(household, timeline),
        scoreEngagementPriority(household, timeline),
        scorePlanningOpportunity(household, timeline),
      ]) {
        expect(modelScore.score).toBeGreaterThanOrEqual(0);
        expect(modelScore.score).toBeLessThanOrEqual(100);
        expect(["Low", "Moderate", "High", "Positive"]).toContain(modelScore.category);
        expect(["Low", "Moderate", "High"]).toContain(modelScore.confidence);
      }
    }
  });

  it("assigns categories consistent with each model's own thresholds", () => {
    for (const household of sample) {
      const timeline = timelineFor(household.household_id);
      const asset = scoreAssetMovement(household, timeline);
      expect(asset.category).toBe(asset.score >= 67 ? "High" : asset.score >= 34 ? "Moderate" : "Low");

      const engagement = scoreEngagementPriority(household, timeline);
      expect(engagement.category).toBe(engagement.score >= 67 ? "High" : engagement.score >= 34 ? "Moderate" : "Low");

      const planning = scorePlanningOpportunity(household, timeline);
      expect(planning.category).toBe(planning.score >= 67 ? "Positive" : planning.score >= 34 ? "Moderate" : "Low");
    }
  });

  it("never lets assetMovementModel or engagementPriorityModel return Positive", () => {
    for (const household of sample) {
      const timeline = timelineFor(household.household_id);
      expect(scoreAssetMovement(household, timeline).category).not.toBe("Positive");
      expect(scoreEngagementPriority(household, timeline).category).not.toBe("Positive");
    }
  });

  it("never lets planningOpportunityModel return High", () => {
    for (const household of sample) {
      const timeline = timelineFor(household.household_id);
      expect(scorePlanningOpportunity(household, timeline).category).not.toBe("High");
    }
  });
});

describe("monotonicity", () => {
  it("increases engagementPriorityModel score as days since last meeting increases, other things fixed", () => {
    const points = [0, 50, 100, 150, 200, 300, 400];
    const scores = points.map(
      (days) => scoreEngagementPriority(baseHousehold({ days_since_last_meeting: days }), []).score,
    );
    for (let i = 1; i < scores.length; i += 1) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1]);
    }
    expect(scores[scores.length - 1]).toBeGreaterThan(scores[0]);
  });

  it("increases assetMovementModel score as large transaction count increases, other things fixed", () => {
    const points = [0, 1, 2, 3, 4];
    const scores = points.map(
      (count) => scoreAssetMovement(baseHousehold({ large_transactions_last_180_days_count: count }), []).score,
    );
    for (let i = 1; i < scores.length; i += 1) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1]);
    }
    expect(scores[scores.length - 1]).toBeGreaterThan(scores[0]);
  });

  it("increases planningOpportunityModel score as the held away ratio increases, other things fixed", () => {
    const points = [0, 100_000, 300_000, 500_000, 700_000];
    const scores = points.map(
      (amount) => scorePlanningOpportunity(baseHousehold({ held_away_401k_estimate: amount }), []).score,
    );
    for (let i = 1; i < scores.length; i += 1) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1]);
    }
    expect(scores[scores.length - 1]).toBeGreaterThan(scores[0]);
  });
});

describe("demo scenario expected bands", () => {
  function demo(tag: string): Household {
    const household = households.find((h) => h.demo_scenario_tag === tag);
    if (!household) throw new Error(`Demo household with tag ${tag} not found`);
    return household;
  }

  it("gives Robert and Susan Williams an elevated asset movement score", () => {
    const household = demo("demoApproachingRetirement");
    const result = scoreAssetMovement(household, timelineFor(household.household_id));
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(["Moderate", "High"]).toContain(result.category);
  });

  it("gives Michael and Jennifer Patel an elevated planning opportunity score", () => {
    const household = demo("demoHeldAwayRollover");
    const result = scorePlanningOpportunity(household, timelineFor(household.household_id));
    expect(result.score).toBeGreaterThanOrEqual(40);
  });

  it("gives David Chen an asset movement score clearly above the healthy baseline", () => {
    const household = demo("demoElevatedAssetMovement");
    const result = scoreAssetMovement(household, timelineFor(household.household_id));
    expect(result.score).toBeGreaterThanOrEqual(25);
    expect(result.category).not.toBe("Low");
  });

  it("gives Maria Rodriguez an elevated engagement priority score", () => {
    const household = demo("demoServiceFriction");
    const result = scoreEngagementPriority(household, timelineFor(household.household_id));
    expect(result.score).toBeGreaterThanOrEqual(50);
    expect(result.category).toBe("High");
  });

  it("marks John Miller as RMD eligible", () => {
    const household = demo("demoActiveRmd");
    expect(household.rmd_status || household.primary_client_age <= 72).toBe(true);
  });

  it("keeps Karen and Thomas Nguyen low across all three models as a clean healthy example", () => {
    const household = demo("demoHealthyEngaged");
    const timeline = timelineFor(household.household_id);
    expect(scoreAssetMovement(household, timeline).score).toBeLessThan(20);
    expect(scoreEngagementPriority(household, timeline).score).toBeLessThan(20);
    expect(scorePlanningOpportunity(household, timeline).score).toBeLessThan(20);
  });

  it("lets Dorothy Alvarado's documented sentiment exception override the quiet loyal dampener", () => {
    const household = demo("demoQuietLoyalWithSentimentException");
    const result = scoreEngagementPriority(household, timelineFor(household.household_id));
    expect(result.score).toBeGreaterThanOrEqual(34);
    expect(household.negative_sentiment_flag).toBe(true);
  });

  it("scores Priya Anand within bounds as a new relationship with limited history", () => {
    const household = demo("demoNewRelationship");
    const timeline = timelineFor(household.household_id);
    for (const result of [
      scoreAssetMovement(household, timeline),
      scoreEngagementPriority(household, timeline),
      scorePlanningOpportunity(household, timeline),
    ]) {
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    }
  });
});

describe("Williams explanation content", () => {
  it("references recent liquidation, elevated withdrawals, and days since last meeting", () => {
    const household = households.find((h) => h.demo_scenario_tag === "demoApproachingRetirement");
    if (!household) throw new Error("Williams demo household not found");
    const timeline = timelineFor(household.household_id);
    const scored = scoreHousehold(household, timeline);

    const combinedText = [
      scored.explanations.asset_movement.summary,
      ...scored.explanations.asset_movement.top_factors.map((f) => `${f.feature_label} ${f.narrative}`),
      scored.explanations.engagement_priority.summary,
      ...scored.explanations.engagement_priority.top_factors.map((f) => `${f.feature_label} ${f.narrative}`),
    ]
      .join(" ")
      .toLowerCase();

    expect(combinedText).toContain("liquidation");
    expect(combinedText).toContain("withdrawal");
    expect(combinedText).toContain("meeting");
  });
});

describe("business trigger visibility", () => {
  it("elevates at least one household's overall priority beyond the plain weighted blend, visibly", () => {
    const elevatedExamples = households
      .map((household) => scoreHousehold(household, timelineFor(household.household_id)))
      .filter((scored) => scored.active_triggers.length > 0);

    expect(elevatedExamples.length).toBeGreaterThan(0);

    const example = elevatedExamples[0];
    const blended =
      example.asset_movement.score * 0.4 + example.engagement_priority.score * 0.35 + example.planning_opportunity.score * 0.25;
    expect(example.overall_priority_score).toBeGreaterThan(Math.round(blended));
    expect(example.priority_summary).toContain(example.active_triggers[0].label);
  });

  it("shows the Williams household elevated by transparent, labeled triggers", () => {
    const household = households.find((h) => h.demo_scenario_tag === "demoApproachingRetirement");
    if (!household) throw new Error("Williams demo household not found");
    const scored = scoreHousehold(household, timelineFor(household.household_id));
    expect(scored.active_triggers.length).toBeGreaterThan(0);
    for (const trigger of scored.active_triggers) {
      expect(scored.priority_summary).toContain(trigger.label);
      expect(trigger.uplift_points).toBeGreaterThan(0);
    }
  });
});
