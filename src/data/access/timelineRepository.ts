import timelines from "@/data/generated/timelines.json";
import type { TimelineEvent } from "@/data/types/timeline";
import { listByCohort as listHouseholdsByCohort } from "./householdRepository";

/*
  Read only access to the generated timeline dataset. getById looks up a
  single event by its own event_id, mirroring householdRepository. To read
  every event for one household, use filterBy with a household_id check.
*/
const allEvents = timelines as TimelineEvent[];

export function getAll(): TimelineEvent[] {
  return allEvents;
}

export function getById(eventId: string): TimelineEvent | undefined {
  return allEvents.find((event) => event.event_id === eventId);
}

export function search(query: string): TimelineEvent[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return allEvents;
  }
  return allEvents.filter((event) => JSON.stringify(event).toLowerCase().includes(normalized));
}

export function filterBy(predicate: (event: TimelineEvent) => boolean): TimelineEvent[] {
  return allEvents.filter(predicate);
}

export function listByCohort(cohortId: string): TimelineEvent[] {
  const householdIds = new Set(listHouseholdsByCohort(cohortId).map((household) => household.household_id));
  return allEvents.filter((event) => householdIds.has(event.household_id));
}
