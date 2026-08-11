import { REFERENCE_DATE, daysSinceReference, startOfReferenceYear } from "./dateUtils";
import { roundTo } from "./prng";
import type { TimelineEvent } from "@/data/types/timeline";

function parseEventDate(eventDate: string): Date {
  return new Date(`${eventDate}T00:00:00.000Z`);
}

export interface TimelineAggregates {
  daysSinceLastMeeting: number;
  meetingsLast12MonthsCount: number;
  daysSinceLastContactAnyChannel: number;
  openServiceTicketsLast90DaysCount: number;
  serviceTicketsLast90DaysCount: number;
  negativeSentimentFlag: boolean;
  netFlowsYtdAmount: number;
  largeTransactionsLast180DaysCount: number;
  daysSinceLastLargeTransaction: number | null;
  lastFinancialReviewDate: string | null;
  jobChangeRecentFlag: boolean;
  lifeEventRecentFlag: boolean;
  rmdWithdrawnYtdAmount: number;
}

/*
  Every one of these fields is computed from the events that were actually
  generated for this household rather than sampled independently, so an
  aggregate can never disagree with the timeline behind it. This is what
  keeps a large withdrawal on the timeline consistent with the transaction
  counts on the household record.
*/
export function deriveAggregatesFromTimeline(
  events: readonly TimelineEvent[],
  tenureMonths: number,
): TimelineAggregates {
  const contactTypes = new Set(["advisor_meeting", "phone_contact", "email_contact"]);
  const meetings = events.filter((e) => e.type === "advisor_meeting");
  const contacts = events.filter((e) => contactTypes.has(e.type));
  const serviceTickets = events.filter((e) => e.type === "service_ticket");
  const largeTransactions = events.filter((e) => e.type === "large_transaction");
  const lifeEvents = events.filter((e) => e.type === "life_event");
  const financialPlanUpdates = events.filter((e) => e.type === "financial_plan_update");
  const deposits = events.filter((e) => e.type === "deposit");
  const withdrawals = events.filter((e) => e.type === "withdrawal");

  const fallbackDays = Math.max(30, tenureMonths * 30);

  const lastMeeting = latestDate(meetings);
  const daysSinceLastMeeting = lastMeeting ? daysSinceReference(lastMeeting) : fallbackDays;

  const lastContact = latestDate(contacts);
  const daysSinceLastContactAnyChannel = lastContact ? daysSinceReference(lastContact) : fallbackDays;

  const meetingsLast12MonthsCount = meetings.filter((e) => daysSinceReference(parseEventDate(e.event_date)) <= 365).length;

  const ticketsLast90 = serviceTickets.filter((e) => daysSinceReference(parseEventDate(e.event_date)) <= 90);
  const serviceTicketsLast90DaysCount = ticketsLast90.length;
  const openServiceTicketsLast90DaysCount = ticketsLast90.filter(
    (e) => e.type === "service_ticket" && e.status === "Open",
  ).length;

  const ticketsLast180 = serviceTickets.filter((e) => daysSinceReference(parseEventDate(e.event_date)) <= 180);
  const negativeSentimentFlag = ticketsLast180.some(
    (e) => e.type === "service_ticket" && e.sentiment === "Negative",
  );

  const largeTransactionsLast180DaysCount = largeTransactions.filter(
    (e) => daysSinceReference(parseEventDate(e.event_date)) <= 180,
  ).length;

  const lastLargeTransaction = latestDate(largeTransactions);
  const daysSinceLastLargeTransaction = lastLargeTransaction ? daysSinceReference(lastLargeTransaction) : null;

  const lastPlanUpdate = latestDate(financialPlanUpdates);
  const lastFinancialReviewDate = lastPlanUpdate ? lastPlanUpdate.toISOString().slice(0, 10) : null;

  const jobChangeRecentFlag = lifeEvents.some(
    (e) =>
      e.type === "life_event" &&
      (e.life_event_category === "JobChange" || e.life_event_category === "Retirement") &&
      daysSinceReference(parseEventDate(e.event_date)) <= 365,
  );
  const lifeEventRecentFlag = lifeEvents.some((e) => daysSinceReference(parseEventDate(e.event_date)) <= 365);

  const yearStart = startOfReferenceYear();
  const isYtd = (date: Date) => date.getTime() >= yearStart.getTime() && date.getTime() <= REFERENCE_DATE.getTime();

  let netFlowsYtdAmount = 0;
  for (const e of deposits) {
    if (e.type === "deposit" && isYtd(parseEventDate(e.event_date))) netFlowsYtdAmount += e.amount;
  }
  for (const e of withdrawals) {
    if (e.type === "withdrawal" && isYtd(parseEventDate(e.event_date))) netFlowsYtdAmount -= e.amount;
  }
  for (const e of largeTransactions) {
    if (e.type === "large_transaction" && isYtd(parseEventDate(e.event_date))) {
      netFlowsYtdAmount += e.direction === "Inflow" ? e.amount : -e.amount;
    }
  }

  let rmdWithdrawnYtdAmount = 0;
  for (const e of withdrawals) {
    if (e.type === "withdrawal" && e.is_rmd && isYtd(parseEventDate(e.event_date))) {
      rmdWithdrawnYtdAmount += e.amount;
    }
  }

  return {
    daysSinceLastMeeting,
    meetingsLast12MonthsCount,
    daysSinceLastContactAnyChannel,
    openServiceTicketsLast90DaysCount,
    serviceTicketsLast90DaysCount,
    negativeSentimentFlag,
    netFlowsYtdAmount: roundTo(netFlowsYtdAmount, 2),
    largeTransactionsLast180DaysCount,
    daysSinceLastLargeTransaction,
    lastFinancialReviewDate,
    jobChangeRecentFlag,
    lifeEventRecentFlag,
    rmdWithdrawnYtdAmount: roundTo(rmdWithdrawnYtdAmount, 2),
  };
}

function latestDate(events: readonly TimelineEvent[]): Date | null {
  if (events.length === 0) return null;
  return events.reduce<Date | null>((latest, event) => {
    const date = parseEventDate(event.event_date);
    return !latest || date.getTime() > latest.getTime() ? date : latest;
  }, null);
}
