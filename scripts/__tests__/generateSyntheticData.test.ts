// @vitest-environment node
import { describe, expect, it } from "vitest";
import { generateDataset, DEFAULT_SEED } from "../generateSyntheticData";
import { COHORT_DEFINITIONS, TOTAL_HOUSEHOLDS } from "../lib/constants";
import type { Household } from "@/data/types/household";
import type { TimelineEvent } from "@/data/types/timeline";

const { households, timelines } = generateDataset(DEFAULT_SEED);

const NULLABLE_FIELDS = new Set<keyof Household>([
  "secondary_client_age",
  "employment_status_secondary",
  "planned_retirement_age",
  "months_to_retirement_estimate",
  "last_financial_review_date",
  "days_since_last_large_transaction",
  "rmd_estimated_annual_amount",
  "demo_scenario_tag",
]);

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

describe("record count", () => {
  it("produces a household count within tolerance of the target", () => {
    expect(households.length).toBeGreaterThanOrEqual(TOTAL_HOUSEHOLDS - 5);
    expect(households.length).toBeLessThanOrEqual(TOTAL_HOUSEHOLDS + 5);
    expect(households.length).toBeGreaterThanOrEqual(395);
    expect(households.length).toBeLessThanOrEqual(405);
  });

  it("gives every household a unique household_id", () => {
    const ids = new Set(households.map((h) => h.household_id));
    expect(ids.size).toBe(households.length);
  });

  it("gives every timeline event a unique event_id", () => {
    const ids = new Set(timelines.map((e) => e.event_id));
    expect(ids.size).toBe(timelines.length);
  });
});

describe("cohort proportions", () => {
  for (const cohort of COHORT_DEFINITIONS) {
    it(`keeps ${cohort.id} within 3 percentage points of its target`, () => {
      const actualCount = households.filter((h) => h.cohort_id === cohort.id).length;
      const actualProportion = actualCount / households.length;
      expect(Math.abs(actualProportion - cohort.targetProportion)).toBeLessThanOrEqual(0.03);
    });
  }

  it("sums cohort counts back to the total household count", () => {
    const sum = COHORT_DEFINITIONS.reduce(
      (acc, cohort) => acc + households.filter((h) => h.cohort_id === cohort.id).length,
      0,
    );
    expect(sum).toBe(households.length);
  });
});

describe("demo scenarios", () => {
  const expectedTags = [
    "demoApproachingRetirement",
    "demoHeldAwayRollover",
    "demoElevatedAssetMovement",
    "demoServiceFriction",
    "demoActiveRmd",
    "demoHealthyEngaged",
    "demoQuietLoyalWithSentimentException",
    "demoNewRelationship",
  ];

  it("includes all eight demo scenario households with the correct tags", () => {
    const tags = households.map((h) => h.demo_scenario_tag).filter((tag): tag is string => tag !== null);
    expect(tags.sort()).toEqual([...expectedTags].sort());
  });

  it("names the five master prompt households exactly as specified", () => {
    const byTag = new Map(households.map((h) => [h.demo_scenario_tag, h]));
    expect(byTag.get("demoApproachingRetirement")?.household_display_name).toBe("Robert and Susan Williams");
    expect(byTag.get("demoHeldAwayRollover")?.household_display_name).toBe("Michael and Jennifer Patel");
    expect(byTag.get("demoElevatedAssetMovement")?.household_display_name).toBe("David Chen");
    expect(byTag.get("demoServiceFriction")?.household_display_name).toBe("Maria Rodriguez");
    expect(byTag.get("demoActiveRmd")?.household_display_name).toBe("John Miller");
  });

  it("gives every timeline event for a demo household a matching household_id", () => {
    const demoIds = new Set(households.filter((h) => h.demo_scenario_tag).map((h) => h.household_id));
    const demoEvents = timelines.filter((e) => demoIds.has(e.household_id));
    expect(demoEvents.length).toBeGreaterThan(0);
  });
});

describe("no null required fields", () => {
  it("never nulls a field outside the documented nullable set", () => {
    const keys = Object.keys(households[0]) as (keyof Household)[];
    for (const household of households) {
      for (const key of keys) {
        if (NULLABLE_FIELDS.has(key)) continue;
        expect(household[key], `${key} on ${household.household_id}`).not.toBeNull();
        expect(household[key], `${key} on ${household.household_id}`).not.toBeUndefined();
      }
    }
  });

  it("always gives a household at least one sensitivity flag", () => {
    for (const household of households) {
      expect(household.sensitivity_flags.length).toBeGreaterThan(0);
    }
  });
});

describe("correlation rule 1: age drives RMD status", () => {
  it("holds for at least 90 percent of households over 72", () => {
    const over72 = households.filter((h) => h.primary_client_age > 72);
    const compliant = over72.filter((h) => h.rmd_status);
    expect(over72.length).toBeGreaterThan(0);
    expect(compliant.length / over72.length).toBeGreaterThanOrEqual(0.9);
  });

  it("never sets an annual amount without an active status, or the reverse", () => {
    for (const household of households) {
      if (household.rmd_status) {
        expect(household.rmd_estimated_annual_amount).not.toBeNull();
      } else {
        expect(household.rmd_estimated_annual_amount).toBeNull();
      }
    }
  });
});

describe("correlation rule 2: approaching retirement raises held away 401k estimates", () => {
  it("keeps the cohort median well above the book median", () => {
    const bookMedian = median(households.map((h) => h.held_away_401k_estimate));
    const cohortValues = households
      .filter((h) => h.cohort_id === "approaching_retirement")
      .map((h) => h.held_away_401k_estimate);
    expect(median(cohortValues)).toBeGreaterThan(bookMedian * 2);
  });
});

describe("correlation rule 3: service friction lengthens the meeting gap", () => {
  it("keeps the cohort average above the book average", () => {
    const bookAverage = average(households.map((h) => h.days_since_last_meeting));
    const cohortAverage = average(
      households.filter((h) => h.cohort_id === "service_friction").map((h) => h.days_since_last_meeting),
    );
    expect(cohortAverage).toBeGreaterThan(bookAverage);
  });
});

describe("correlation rule 4: healthy engagement keeps the review current", () => {
  it("holds for at least 90 percent of the healthy engaged cohort", () => {
    const cohortHouseholds = households.filter((h) => h.cohort_id === "healthy_engaged");
    const compliant = cohortHouseholds.filter(
      (h) => h.last_financial_review_date !== null && daysAgo(h.last_financial_review_date) <= 365,
    );
    expect(compliant.length / cohortHouseholds.length).toBeGreaterThanOrEqual(0.9);
  });
});

describe("correlation rule 6: new relationships are excluded from history dependent cohorts", () => {
  it("never places a household with less than 18 months tenure into healthy engaged or quiet loyal", () => {
    const violators = households.filter(
      (h) => (h.cohort_id === "healthy_engaged" || h.cohort_id === "quiet_loyal") && h.tenure_months < 18,
    );
    expect(violators).toHaveLength(0);
  });
});

describe("correlation rule 7: repeated outflows raise the asset movement count", () => {
  it("gives at least 90 percent of the elevated asset movement cohort two or more large transactions in 180 days", () => {
    const cohortHouseholds = households.filter((h) => h.cohort_id === "elevated_asset_movement");
    const compliant = cohortHouseholds.filter((h) => h.large_transactions_last_180_days_count >= 2);
    expect(compliant.length / cohortHouseholds.length).toBeGreaterThanOrEqual(0.9);
  });
});

describe("correlation rule 8: scheduled RMD withdrawals do not by themselves raise asset movement", () => {
  it("keeps large transaction counts low for at least 90 percent of the active RMD cohort", () => {
    const cohortHouseholds = households.filter((h) => h.cohort_id === "active_rmd");
    const compliant = cohortHouseholds.filter((h) => h.large_transactions_last_180_days_count === 0);
    expect(compliant.length / cohortHouseholds.length).toBeGreaterThanOrEqual(0.9);
  });
});

describe("correlation rule 9: concentration flag can be a proxy", () => {
  it("flags PortfolioConcentrationProxy whenever concentration is driven by a thin account structure", () => {
    const thinConcentrated = households.filter((h) => h.concentration_flag && h.number_of_accounts <= 2);
    for (const household of thinConcentrated) {
      expect(household.sensitivity_flags).toContain("PortfolioConcentrationProxy");
    }
  });
});

describe("correlation rule 10: recent transition with meaningful held away assets signals a rollover opportunity", () => {
  it("gives most of the held away rollover cohort a recent job change or retirement flag", () => {
    const cohortHouseholds = households.filter((h) => h.cohort_id === "held_away_rollover");
    const compliant = cohortHouseholds.filter((h) => h.job_change_recent_flag || h.life_event_recent_flag);
    expect(cohortHouseholds.length).toBeGreaterThan(0);
    expect(compliant.length / cohortHouseholds.length).toBeGreaterThanOrEqual(0.9);
  });
});

describe("timeline coherence", () => {
  it("keeps every event date within the household tenure window", () => {
    const byHousehold = new Map<string, Household>(households.map((h) => [h.household_id, h]));
    for (const event of timelines) {
      const household = byHousehold.get(event.household_id);
      expect(household).toBeDefined();
      if (!household) continue;
      const eventDate = new Date(`${event.event_date}T00:00:00.000Z`);
      const onboarding = new Date(`${household.onboarding_date}T00:00:00.000Z`);
      expect(eventDate.getTime()).toBeGreaterThanOrEqual(onboarding.getTime());
    }
  });

  it("keeps large_transactions_last_180_days_count consistent with the actual timeline", () => {
    const eventsByHousehold = groupByHouseholdId(timelines);
    for (const household of households) {
      const events = eventsByHousehold.get(household.household_id) ?? [];
      const actualCount = events.filter(
        (e) => e.type === "large_transaction" && daysAgo(e.event_date) <= 180,
      ).length;
      expect(actualCount).toBe(household.large_transactions_last_180_days_count);
    }
  });

  it("keeps service ticket counts consistent with the actual timeline", () => {
    const eventsByHousehold = groupByHouseholdId(timelines);
    for (const household of households) {
      const events = eventsByHousehold.get(household.household_id) ?? [];
      const actualCount = events.filter((e) => e.type === "service_ticket" && daysAgo(e.event_date) <= 90).length;
      expect(actualCount).toBe(household.service_tickets_last_90_days_count);
    }
  });
});

describe("determinism", () => {
  it("produces byte identical output for the same seed", () => {
    const first = generateDataset("determinism_check_seed");
    const second = generateDataset("determinism_check_seed");
    expect(JSON.stringify(first.households)).toBe(JSON.stringify(second.households));
    expect(JSON.stringify(first.timelines)).toBe(JSON.stringify(second.timelines));
  });

  it("produces a different dataset for a different seed", () => {
    const first = generateDataset("seed_one");
    const second = generateDataset("seed_two");
    expect(JSON.stringify(first.households)).not.toBe(JSON.stringify(second.households));
  });
});

function average(values: number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length);
}

function daysAgo(isoDate: string): number {
  const REFERENCE_DATE = new Date("2026-06-30T00:00:00.000Z");
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  return Math.round((REFERENCE_DATE.getTime() - date.getTime()) / 86_400_000);
}

function groupByHouseholdId(events: readonly TimelineEvent[]): Map<string, TimelineEvent[]> {
  const map = new Map<string, TimelineEvent[]>();
  for (const event of events) {
    const list = map.get(event.household_id) ?? [];
    list.push(event);
    map.set(event.household_id, list);
  }
  return map;
}
