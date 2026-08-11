import { describe, expect, it } from "vitest";
import { groupTimelineEventsByMonth } from "@/lib/timelineFormatting";
import type { TimelineEvent } from "@/data/types/timeline";

function meeting(id: string, date: string): TimelineEvent {
  return {
    event_id: id,
    household_id: "hh_test",
    event_date: date,
    type: "advisor_meeting",
    meeting_channel: "Video",
    meeting_topic: "Portfolio review",
    duration_minutes: 30,
  };
}

describe("groupTimelineEventsByMonth", () => {
  it("groups an event under the month it actually happened in, regardless of local timezone", () => {
    const groups = groupTimelineEventsByMonth([meeting("evt_1", "2026-06-25")]);
    expect(groups).toHaveLength(1);
    expect(groups[0].monthLabel).toBe("June 2026");
  });

  it("orders months and events within a month in reverse chronological order", () => {
    const groups = groupTimelineEventsByMonth([
      meeting("evt_1", "2026-04-05"),
      meeting("evt_2", "2026-06-01"),
      meeting("evt_3", "2026-06-25"),
      meeting("evt_4", "2026-05-15"),
    ]);
    expect(groups.map((group) => group.monthLabel)).toEqual(["June 2026", "May 2026", "April 2026"]);
    expect(groups[0].events.map((event) => event.event_id)).toEqual(["evt_3", "evt_2"]);
  });

  it("does not misplace an event dated on the first day of a month", () => {
    const groups = groupTimelineEventsByMonth([meeting("evt_1", "2026-01-01")]);
    expect(groups[0].monthLabel).toBe("January 2026");
  });
});
