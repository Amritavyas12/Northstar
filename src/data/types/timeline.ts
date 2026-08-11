/*
  A household relationship is a sequence of events over time, not just a
  snapshot. This file defines that sequence as a discriminated union, one
  interface per event type, so a consumer can narrow on the type field and
  get full type safety on the fields specific to that event.
*/

import type { AccountType } from "@/data/types/household";

export type TimelineEventType =
  | "advisor_meeting"
  | "phone_contact"
  | "email_contact"
  | "deposit"
  | "withdrawal"
  | "service_ticket"
  | "financial_plan_update"
  | "life_event"
  | "large_transaction"
  | "portfolio_rebalance"
  | "statement_delivered";

interface TimelineEventBase {
  event_id: string;
  household_id: string;
  event_date: string;
}

export interface AdvisorMeetingEvent extends TimelineEventBase {
  type: "advisor_meeting";
  meeting_channel: "InPerson" | "Video" | "Phone";
  meeting_topic: string;
  duration_minutes: number;
}

export interface PhoneContactEvent extends TimelineEventBase {
  type: "phone_contact";
  initiated_by: "Advisor" | "Client";
  duration_minutes: number;
}

export interface EmailContactEvent extends TimelineEventBase {
  type: "email_contact";
  initiated_by: "Advisor" | "Client";
  subject_category: string;
}

export interface DepositEvent extends TimelineEventBase {
  type: "deposit";
  amount: number;
  destination_account_type: AccountType;
}

export interface WithdrawalEvent extends TimelineEventBase {
  type: "withdrawal";
  amount: number;
  reason_category: string;
  is_rmd: boolean;
}

export interface ServiceTicketEvent extends TimelineEventBase {
  type: "service_ticket";
  category: string;
  sentiment: "Positive" | "Neutral" | "Negative";
  status: "Open" | "Resolved";
  resolution_days: number | null;
}

export interface FinancialPlanUpdateEvent extends TimelineEventBase {
  type: "financial_plan_update";
  plan_type: string;
  goals_covered_count: number;
}

export type LifeEventCategory =
  | "Retirement"
  | "JobChange"
  | "Marriage"
  | "Birth"
  | "Inheritance"
  | "Relocation"
  | "HealthChange"
  | "Widowhood";

export interface LifeEvent extends TimelineEventBase {
  type: "life_event";
  life_event_category: LifeEventCategory;
  notes: string;
}

export interface LargeTransactionEvent extends TimelineEventBase {
  type: "large_transaction";
  amount: number;
  direction: "Inflow" | "Outflow";
  transaction_category: string;
}

export interface PortfolioRebalanceEvent extends TimelineEventBase {
  type: "portfolio_rebalance";
  drift_before_percent: number;
  drift_after_percent: number;
  trigger: "Scheduled" | "AdvisorInitiated" | "Threshold";
}

export interface StatementDeliveredEvent extends TimelineEventBase {
  type: "statement_delivered";
  delivery_channel: "Mail" | "Email" | "Portal";
  statement_period: string;
}

export type TimelineEvent =
  | AdvisorMeetingEvent
  | PhoneContactEvent
  | EmailContactEvent
  | DepositEvent
  | WithdrawalEvent
  | ServiceTicketEvent
  | FinancialPlanUpdateEvent
  | LifeEvent
  | LargeTransactionEvent
  | PortfolioRebalanceEvent
  | StatementDeliveredEvent;
