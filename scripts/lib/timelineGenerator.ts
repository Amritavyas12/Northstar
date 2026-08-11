import { chance, pick, randomFloat, randomInt, roundTo, type Rng } from "./prng";
import { REFERENCE_DATE, addMonths, subtractMonths } from "./dateUtils";
import { TimelineEventBuilder } from "./timelineEvents";
import { TIMELINE_MONTHS, type CohortId } from "./constants";
import type { AccountType } from "@/data/types/household";
import type { TimelineEvent } from "@/data/types/timeline";

export interface TimelineGenerationInput {
  householdId: string;
  cohortId: CohortId;
  tenureMonths: number;
  aumTotal: number;
  accountTypesHeld: readonly AccountType[];
  rmdEligible: boolean;
  rmdAnnualTarget: number;
  /* Correlation rule 2 exception: approaching retirement, plan already rolled over. */
  alreadyRolledOverException: boolean;
  /* Correlation rule 10 exception: rollover opportunity already acted on. */
  rolloverActedOnException: boolean;
  /* Correlation rule 3 exception: friction present but recently, well resolved. */
  serviceFrictionFastResolutionException: boolean;
  /* Correlation rule 7 exception: outflow has a benign, identified cause. */
  benignOutflowException: boolean;
  /* Correlation rule 8 exception: an RMD withdrawal unusually large for the household. */
  largeRmdException: boolean;
  /* Correlation rule 5 exception: quiet tenure broken by a documented negative sentiment. */
  quietLoyalSentimentException: boolean;
}

function randomDateInRange(rng: Rng, start: Date, end: Date): Date {
  const startMs = start.getTime();
  const endMs = Math.max(end.getTime(), startMs);
  return new Date(startMs + rng() * (endMs - startMs));
}

function pickDeliveryChannel(rng: Rng) {
  return pick(rng, ["Portal", "Portal", "Portal", "Email", "Email", "Mail"] as const);
}

function statementPeriodLabel(date: Date): string {
  const quarter = Math.floor(date.getUTCMonth() / 3) + 1;
  return `${date.getUTCFullYear()} Q${quarter}`;
}

function addQuarterlyStatements(builder: TimelineEventBuilder, rng: Rng, windowStart: Date): void {
  let cursor = new Date(windowStart.getTime());
  while (cursor.getTime() < REFERENCE_DATE.getTime()) {
    builder.addStatementDelivered(cursor, pickDeliveryChannel(rng), statementPeriodLabel(cursor));
    cursor = addMonths(cursor, 3);
  }
}

function addPortfolioRebalances(builder: TimelineEventBuilder, rng: Rng, windowStart: Date): void {
  const count = randomInt(rng, 1, 3);
  for (let i = 0; i < count; i += 1) {
    const date = randomDateInRange(rng, windowStart, REFERENCE_DATE);
    const driftBefore = roundTo(randomFloat(rng, 4, 14), 1);
    const driftAfter = roundTo(randomFloat(rng, 0.5, 3), 1);
    const trigger = pick(rng, ["Scheduled", "Scheduled", "Threshold", "AdvisorInitiated"] as const);
    builder.addPortfolioRebalance(date, driftBefore, driftAfter, trigger);
  }
}

function addPeriodicDeposits(
  builder: TimelineEventBuilder,
  rng: Rng,
  windowStart: Date,
  aumTotal: number,
  accountTypesHeld: readonly AccountType[],
): void {
  const destination = accountTypesHeld[0] ?? "TaxableIndividual";
  const count = randomInt(rng, 0, 4);
  for (let i = 0; i < count; i += 1) {
    const date = randomDateInRange(rng, windowStart, REFERENCE_DATE);
    const amount = roundTo(aumTotal * randomFloat(rng, 0.005, 0.03), 2);
    builder.addDeposit(date, amount, destination);
  }
}

function addScatteredContacts(builder: TimelineEventBuilder, rng: Rng, windowStart: Date, density: number): void {
  const windowDays = Math.max(1, Math.round((REFERENCE_DATE.getTime() - windowStart.getTime()) / 86_400_000));
  const contactCount = Math.round((windowDays / 30) * density);
  for (let i = 0; i < contactCount; i += 1) {
    const date = randomDateInRange(rng, windowStart, REFERENCE_DATE);
    if (chance(rng, 0.5)) {
      builder.addPhoneContact(date, pick(rng, ["Advisor", "Client"] as const), randomInt(rng, 5, 25));
    } else {
      builder.addEmailContact(
        date,
        pick(rng, ["Advisor", "Client"] as const),
        pick(rng, ["Account question", "Statement question", "General update", "Planning follow up"] as const),
      );
    }
  }
}

function addMeetingSequence(
  builder: TimelineEventBuilder,
  rng: Rng,
  windowStart: Date,
  lastMeetingDaysAgo: number,
  intervalDaysRange: readonly [number, number],
): void {
  const lastMeeting = new Date(REFERENCE_DATE.getTime() - lastMeetingDaysAgo * 86_400_000);
  if (lastMeeting.getTime() < windowStart.getTime()) {
    return;
  }
  let cursor = new Date(lastMeeting.getTime());
  const topics = ["Portfolio review", "Planning check in", "Annual review", "Market update", "Life update"] as const;
  const channels = ["InPerson", "Video", "Phone"] as const;
  while (cursor.getTime() >= windowStart.getTime()) {
    builder.addAdvisorMeeting(cursor, pick(rng, channels), pick(rng, topics), randomInt(rng, 20, 60));
    const gap = randomInt(rng, intervalDaysRange[0], intervalDaysRange[1]);
    cursor = new Date(cursor.getTime() - gap * 86_400_000);
  }
}

function addFinancialPlanUpdate(
  builder: TimelineEventBuilder,
  daysAgo: number,
  planType: string,
  goalsCoveredCount: number,
): void {
  const date = new Date(REFERENCE_DATE.getTime() - daysAgo * 86_400_000);
  builder.addFinancialPlanUpdate(date, planType, goalsCoveredCount);
}

function addServiceTickets(
  builder: TimelineEventBuilder,
  rng: Rng,
  windowStart: Date,
  count90Days: number,
  fastResolutionException: boolean,
): void {
  const categories = ["Statement discrepancy", "Online access issue", "Fee question", "Transfer delay", "Beneficiary update"] as const;
  for (let i = 0; i < count90Days; i += 1) {
    const daysAgo = randomInt(rng, 1, 89);
    const date = new Date(REFERENCE_DATE.getTime() - daysAgo * 86_400_000);
    const isMostRecent = i === 0 && fastResolutionException;
    const sentiment = isMostRecent ? "Positive" : pick(rng, ["Negative", "Negative", "Neutral"] as const);
    const status = isMostRecent || chance(rng, 0.7) ? "Resolved" : "Open";
    const resolutionDays = status === "Resolved" ? (isMostRecent ? randomInt(rng, 1, 5) : randomInt(rng, 3, 21)) : null;
    builder.addServiceTicket(date, pick(rng, categories), sentiment, status, resolutionDays);
  }
  const olderCount = randomInt(rng, 0, 2);
  for (let i = 0; i < olderCount; i += 1) {
    const date = randomDateInRange(rng, windowStart, new Date(REFERENCE_DATE.getTime() - 90 * 86_400_000));
    builder.addServiceTicket(date, pick(rng, categories), "Neutral", "Resolved", randomInt(rng, 2, 14));
  }
}

function addRmdWithdrawals(
  builder: TimelineEventBuilder,
  rng: Rng,
  windowStart: Date,
  annualTarget: number,
  largeException: boolean,
): void {
  let cursor = new Date(REFERENCE_DATE.getTime());
  let yearIndex = 0;
  while (cursor.getTime() > windowStart.getTime()) {
    const installments = 4;
    for (let i = 0; i < installments; i += 1) {
      const daysBack = yearIndex * 365 + i * 91 + randomInt(rng, 0, 10);
      const date = new Date(REFERENCE_DATE.getTime() - daysBack * 86_400_000);
      if (date.getTime() < windowStart.getTime()) continue;
      const isExceptionInstallment = largeException && yearIndex === 0 && i === 0;
      const amount = roundTo(
        isExceptionInstallment
          ? (annualTarget / installments) * randomFloat(rng, 2.5, 3.5)
          : (annualTarget / installments) * randomFloat(rng, 0.85, 1.15),
        2,
      );
      builder.addWithdrawal(date, amount, "Required minimum distribution", true);
      if (isExceptionInstallment) {
        builder.addLargeTransaction(date, amount, "Outflow", "Required minimum distribution");
      }
    }
    yearIndex += 1;
    cursor = new Date(cursor.getTime() - 365 * 86_400_000);
  }
}

export function generateHouseholdTimeline(rng: Rng, input: TimelineGenerationInput): TimelineEvent[] {
  const builder = new TimelineEventBuilder(input.householdId);
  const windowMonths = Math.min(TIMELINE_MONTHS, input.tenureMonths);
  const windowStart = subtractMonths(REFERENCE_DATE, windowMonths);

  addQuarterlyStatements(builder, rng, windowStart);
  addPortfolioRebalances(builder, rng, windowStart);

  switch (input.cohortId) {
    case "healthy_engaged": {
      addPeriodicDeposits(builder, rng, windowStart, input.aumTotal, input.accountTypesHeld);
      addScatteredContacts(builder, rng, windowStart, 1.2);
      addMeetingSequence(builder, rng, windowStart, randomInt(rng, 10, 80), [70, 100]);
      if (chance(rng, 0.95)) {
        addFinancialPlanUpdate(builder, randomInt(rng, 30, 300), "Comprehensive review", randomInt(rng, 3, 5));
      } else {
        addFinancialPlanUpdate(builder, randomInt(rng, 370, 420), "Comprehensive review", randomInt(rng, 3, 5));
      }
      break;
    }
    case "quiet_loyal": {
      addPeriodicDeposits(builder, rng, windowStart, input.aumTotal, input.accountTypesHeld);
      addScatteredContacts(builder, rng, windowStart, 0.3);
      addMeetingSequence(builder, rng, windowStart, randomInt(rng, 150, 380), [150, 260]);
      addFinancialPlanUpdate(builder, randomInt(rng, 380, 700), "Comprehensive review", randomInt(rng, 2, 4));
      if (input.quietLoyalSentimentException) {
        const ticketDaysAgo = randomInt(rng, 10, 89);
        const ticketDate = new Date(REFERENCE_DATE.getTime() - ticketDaysAgo * 86_400_000);
        builder.addServiceTicket(
          ticketDate,
          pick(rng, ["Statement discrepancy", "Fee question", "Transfer delay"] as const),
          "Negative",
          "Resolved",
          randomInt(rng, 5, 21),
        );
      }
      break;
    }
    case "approaching_retirement": {
      addPeriodicDeposits(builder, rng, windowStart, input.aumTotal, input.accountTypesHeld);
      addScatteredContacts(builder, rng, windowStart, 0.9);
      addMeetingSequence(builder, rng, windowStart, randomInt(rng, 20, 120), [80, 130]);
      addFinancialPlanUpdate(builder, randomInt(rng, 20, 200), "Retirement income plan", randomInt(rng, 1, 3));
      if (input.alreadyRolledOverException) {
        const jobChangeDaysAgo = randomInt(rng, 760, 900);
        const jobChangeDate = new Date(REFERENCE_DATE.getTime() - jobChangeDaysAgo * 86_400_000);
        builder.addLifeEvent(jobChangeDate, "JobChange", "Left a prior employer plan behind before this relationship began tracking it closely");
        const rolloverDate = new Date(jobChangeDate.getTime() + randomInt(rng, 20, 60) * 86_400_000);
        builder.addLargeTransaction(rolloverDate, roundTo(input.aumTotal * randomFloat(rng, 0.2, 0.4), 2), "Inflow", "Employer plan rollover");
      }
      break;
    }
    case "active_rmd": {
      addScatteredContacts(builder, rng, windowStart, 0.5);
      addMeetingSequence(builder, rng, windowStart, randomInt(rng, 30, 200), [120, 200]);
      addFinancialPlanUpdate(builder, randomInt(rng, 60, 400), "Distribution review", randomInt(rng, 1, 3));
      addRmdWithdrawals(builder, rng, windowStart, input.rmdAnnualTarget, input.largeRmdException);
      break;
    }
    case "service_friction": {
      addPeriodicDeposits(builder, rng, windowStart, input.aumTotal, input.accountTypesHeld);
      addScatteredContacts(builder, rng, windowStart, 0.6);
      const lastMeetingDaysAgo = input.serviceFrictionFastResolutionException
        ? randomInt(rng, 20, 90)
        : randomInt(rng, 150, 450);
      addMeetingSequence(builder, rng, windowStart, lastMeetingDaysAgo, [140, 220]);
      addFinancialPlanUpdate(builder, randomInt(rng, 200, 500), "Comprehensive review", randomInt(rng, 1, 3));
      addServiceTickets(builder, rng, windowStart, randomInt(rng, 3, 5), input.serviceFrictionFastResolutionException);
      break;
    }
    case "elevated_asset_movement": {
      addPeriodicDeposits(builder, rng, windowStart, input.aumTotal, input.accountTypesHeld);
      addScatteredContacts(builder, rng, windowStart, 0.7);
      addMeetingSequence(builder, rng, windowStart, randomInt(rng, 30, 180), [90, 160]);
      addFinancialPlanUpdate(builder, randomInt(rng, 60, 300), "Comprehensive review", randomInt(rng, 2, 4));
      const outflowCount = randomInt(rng, 2, 3);
      for (let i = 0; i < outflowCount; i += 1) {
        const daysAgo = randomInt(rng, 5, 175);
        const date = new Date(REFERENCE_DATE.getTime() - daysAgo * 86_400_000);
        const amount = roundTo(input.aumTotal * randomFloat(rng, 0.05, 0.2), 2);
        const category = input.benignOutflowException
          ? pick(rng, ["Real estate purchase", "Education expense"] as const)
          : "Large withdrawal";
        builder.addLargeTransaction(date, amount, "Outflow", category);
      }
      break;
    }
    case "held_away_rollover": {
      addPeriodicDeposits(builder, rng, windowStart, input.aumTotal, input.accountTypesHeld);
      addScatteredContacts(builder, rng, windowStart, 0.8);
      addMeetingSequence(builder, rng, windowStart, randomInt(rng, 20, 150), [80, 140]);
      const lifeEventDaysAgo = randomInt(rng, 30, 350);
      const lifeEventDate = new Date(REFERENCE_DATE.getTime() - lifeEventDaysAgo * 86_400_000);
      const category = chance(rng, 0.6) ? "JobChange" : "Retirement";
      builder.addLifeEvent(lifeEventDate, category, "A recent transition left a meaningful balance sitting in a prior employer plan");
      if (input.rolloverActedOnException) {
        const planDate = new Date(lifeEventDate.getTime() + randomInt(rng, 10, 40) * 86_400_000);
        builder.addFinancialPlanUpdate(planDate, "Rollover consolidation plan", randomInt(rng, 2, 4));
      } else {
        addFinancialPlanUpdate(builder, randomInt(rng, 60, 300), "Comprehensive review", randomInt(rng, 2, 4));
      }
      break;
    }
    case "new_relationship": {
      addPeriodicDeposits(builder, rng, windowStart, input.aumTotal, input.accountTypesHeld);
      addScatteredContacts(builder, rng, windowStart, 1.5);
      const meetingCount = randomInt(rng, 1, 3);
      for (let i = 0; i < meetingCount; i += 1) {
        const date = randomDateInRange(rng, windowStart, REFERENCE_DATE);
        builder.addAdvisorMeeting(date, pick(rng, ["InPerson", "Video", "Phone"] as const), "Onboarding", randomInt(rng, 30, 60));
      }
      if (chance(rng, 0.4)) {
        addFinancialPlanUpdate(builder, randomInt(rng, 5, Math.max(6, windowMonths * 30 - 1)), "Initial plan draft", randomInt(rng, 1, 2));
      }
      break;
    }
    default:
      break;
  }

  return builder.build();
}
