import type { AccountType } from "@/data/types/household";
import type {
  AdvisorMeetingEvent,
  LargeTransactionEvent,
  LifeEventCategory,
  PortfolioRebalanceEvent,
  ServiceTicketEvent,
  StatementDeliveredEvent,
  TimelineEvent,
} from "@/data/types/timeline";
import { toIsoDate } from "./dateUtils";

/*
  One builder per household. Every add method appends a fully typed event
  and hands back nothing, since the caller only needs the final sorted
  array from build(). event_id is derived from a per household counter, so
  the same generation sequence always produces the same ids.
*/
export class TimelineEventBuilder {
  private readonly events: TimelineEvent[] = [];
  private counter = 0;

  constructor(private readonly householdId: string) {}

  private nextId(): string {
    this.counter += 1;
    return `${this.householdId}_evt_${this.counter}`;
  }

  addAdvisorMeeting(
    date: Date,
    meetingChannel: AdvisorMeetingEvent["meeting_channel"],
    meetingTopic: string,
    durationMinutes: number,
  ): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "advisor_meeting",
      meeting_channel: meetingChannel,
      meeting_topic: meetingTopic,
      duration_minutes: durationMinutes,
    });
  }

  addPhoneContact(date: Date, initiatedBy: "Advisor" | "Client", durationMinutes: number): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "phone_contact",
      initiated_by: initiatedBy,
      duration_minutes: durationMinutes,
    });
  }

  addEmailContact(date: Date, initiatedBy: "Advisor" | "Client", subjectCategory: string): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "email_contact",
      initiated_by: initiatedBy,
      subject_category: subjectCategory,
    });
  }

  addDeposit(date: Date, amount: number, destinationAccountType: AccountType): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "deposit",
      amount,
      destination_account_type: destinationAccountType,
    });
  }

  addWithdrawal(date: Date, amount: number, reasonCategory: string, isRmd: boolean): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "withdrawal",
      amount,
      reason_category: reasonCategory,
      is_rmd: isRmd,
    });
  }

  addServiceTicket(
    date: Date,
    category: string,
    sentiment: ServiceTicketEvent["sentiment"],
    status: ServiceTicketEvent["status"],
    resolutionDays: number | null,
  ): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "service_ticket",
      category,
      sentiment,
      status,
      resolution_days: resolutionDays,
    });
  }

  addFinancialPlanUpdate(date: Date, planType: string, goalsCoveredCount: number): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "financial_plan_update",
      plan_type: planType,
      goals_covered_count: goalsCoveredCount,
    });
  }

  addLifeEvent(date: Date, category: LifeEventCategory, notes: string): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "life_event",
      life_event_category: category,
      notes,
    });
  }

  addLargeTransaction(
    date: Date,
    amount: number,
    direction: LargeTransactionEvent["direction"],
    transactionCategory: string,
  ): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "large_transaction",
      amount,
      direction,
      transaction_category: transactionCategory,
    });
  }

  addPortfolioRebalance(
    date: Date,
    driftBeforePercent: number,
    driftAfterPercent: number,
    trigger: PortfolioRebalanceEvent["trigger"],
  ): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "portfolio_rebalance",
      drift_before_percent: driftBeforePercent,
      drift_after_percent: driftAfterPercent,
      trigger,
    });
  }

  addStatementDelivered(
    date: Date,
    deliveryChannel: StatementDeliveredEvent["delivery_channel"],
    statementPeriod: string,
  ): void {
    this.events.push({
      event_id: this.nextId(),
      household_id: this.householdId,
      event_date: toIsoDate(date),
      type: "statement_delivered",
      delivery_channel: deliveryChannel,
      statement_period: statementPeriod,
    });
  }

  build(): TimelineEvent[] {
    return [...this.events].sort((a, b) => {
      const dateCompare = a.event_date.localeCompare(b.event_date);
      return dateCompare !== 0 ? dateCompare : a.event_id.localeCompare(b.event_id);
    });
  }
}
