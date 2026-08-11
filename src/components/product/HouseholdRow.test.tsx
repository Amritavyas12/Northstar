import { describe, expect, it, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { HouseholdRow } from "@/components/product/HouseholdRow";
import { getAll as getAllHouseholds } from "@/data/access/householdRepository";
import { getAll as getAllTimelines } from "@/data/access/timelineRepository";
import { scoreHousehold } from "@/services/scoringService";
import { useFeedbackStore } from "@/store/feedbackStore";
import { useAuditStore } from "@/store/auditStore";

const household = getAllHouseholds().find((h) => h.demo_scenario_tag === "demoApproachingRetirement");
if (!household) throw new Error("Williams demo household not found for this test");
const timeline = getAllTimelines().filter((event) => event.household_id === household.household_id);
const scored = scoreHousehold(household, timeline);

beforeEach(() => {
  useFeedbackStore.getState().clear();
  useAuditStore.getState().clear();
});

describe("HouseholdRow feedback", () => {
  it("writes a matching entry to both feedbackStore and auditStore when a feedback button is clicked", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HouseholdRow household={household} scored={scored} />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { expanded: false }));
    await user.click(screen.getByRole("button", { name: "Contact Client" }));

    const feedbackEntries = useFeedbackStore.getState().entries;
    const auditRecords = useAuditStore.getState().records;

    expect(feedbackEntries).toHaveLength(1);
    expect(feedbackEntries[0]).toMatchObject({
      household_id: household.household_id,
      action: "ConfirmedForOutreach",
    });

    expect(auditRecords).toHaveLength(1);
    expect(auditRecords[0]).toMatchObject({
      household_id: household.household_id,
      action: "ConfirmedForOutreach",
      advisor_id: "advisor_alex_morgan",
    });
    expect(auditRecords[0].top_factors.length).toBeGreaterThan(0);
    expect(auditRecords[0].score).toBeGreaterThanOrEqual(0);
  });
});
