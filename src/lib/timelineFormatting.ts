import {
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  CalendarCheck,
  FileBarChart,
  FileText,
  LifeBuoy,
  Mail,
  Phone,
  RefreshCw,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { AccountType } from "@/data/types/household";
import type { LifeEventCategory, TimelineEvent, TimelineEventType } from "@/data/types/timeline";
import { formatCurrency } from "@/lib/formatters";

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  TaxableIndividual: "taxable individual account",
  TaxableJoint: "taxable joint account",
  TraditionalIRA: "traditional IRA",
  RothIRA: "Roth IRA",
  Employer401k: "employer retirement plan",
  Trust: "trust account",
  EducationSavings: "education savings account",
};

const LIFE_EVENT_LABELS: Record<LifeEventCategory, string> = {
  Retirement: "Retirement",
  JobChange: "Job change",
  Marriage: "Marriage",
  Birth: "Birth",
  Inheritance: "Inheritance",
  Relocation: "Relocation",
  HealthChange: "Health change",
  Widowhood: "Widowhood",
};

const MEETING_CHANNEL_LABELS: Record<string, string> = {
  InPerson: "in person",
  Video: "video",
  Phone: "phone",
};

const REBALANCE_TRIGGER_LABELS: Record<string, string> = {
  Scheduled: "a scheduled review",
  AdvisorInitiated: "an advisor initiated review",
  Threshold: "a drift threshold",
};

export const TIMELINE_EVENT_ICONS: Record<TimelineEventType, LucideIcon> = {
  advisor_meeting: CalendarCheck,
  phone_contact: Phone,
  email_contact: Mail,
  deposit: ArrowDownCircle,
  withdrawal: ArrowUpCircle,
  service_ticket: LifeBuoy,
  financial_plan_update: FileText,
  life_event: Sparkles,
  large_transaction: ArrowLeftRight,
  portfolio_rebalance: RefreshCw,
  statement_delivered: FileBarChart,
};

/*
  Every branch returns a single, human readable sentence with no hyphens,
  built directly from the event's own fields, never a summary that could
  drift from the underlying record.
*/
export function describeTimelineEvent(event: TimelineEvent): string {
  switch (event.type) {
    case "advisor_meeting":
      return `Advisor meeting about ${event.meeting_topic.toLowerCase()}, held ${MEETING_CHANNEL_LABELS[event.meeting_channel]}, ${event.duration_minutes} minutes.`;
    case "phone_contact":
      return `Phone call initiated by the ${event.initiated_by.toLowerCase()}, ${event.duration_minutes} minutes.`;
    case "email_contact":
      return `Email initiated by the ${event.initiated_by.toLowerCase()} about ${event.subject_category.toLowerCase()}.`;
    case "deposit":
      return `Deposit of ${formatCurrency(event.amount)} to the ${ACCOUNT_TYPE_LABELS[event.destination_account_type]}.`;
    case "withdrawal":
      return `Withdrawal of ${formatCurrency(event.amount)} for ${event.reason_category.toLowerCase()}${
        event.is_rmd ? ", as a required minimum distribution" : ""
      }.`;
    case "service_ticket":
      return `Service ticket about ${event.category.toLowerCase()}, ${event.sentiment.toLowerCase()} sentiment, ${event.status.toLowerCase()}${
        event.resolution_days !== null ? ` in ${event.resolution_days} days` : ""
      }.`;
    case "financial_plan_update":
      return `Financial plan update: ${event.plan_type.toLowerCase()}, covering ${event.goals_covered_count} goals.`;
    case "life_event":
      return `Life event, ${LIFE_EVENT_LABELS[event.life_event_category].toLowerCase()}. ${event.notes}`;
    case "large_transaction":
      return `${event.direction === "Inflow" ? "Inflow" : "Outflow"} of ${formatCurrency(event.amount)} for ${event.transaction_category.toLowerCase()}.`;
    case "portfolio_rebalance":
      return `Portfolio rebalance following ${REBALANCE_TRIGGER_LABELS[event.trigger]}, drift reduced from ${event.drift_before_percent} percent to ${event.drift_after_percent} percent.`;
    case "statement_delivered":
      return `Statement delivered by ${event.delivery_channel.toLowerCase()} for ${event.statement_period}.`;
    default:
      return "Event on file.";
  }
}

export interface TimelineMonthGroup {
  monthKey: string;
  monthLabel: string;
  events: TimelineEvent[];
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/*
  Groups events by calendar month and sorts both the months and the events
  within each month in reverse chronological order, so the most recent
  activity always reads first.
*/
export function groupTimelineEventsByMonth(events: readonly TimelineEvent[]): TimelineMonthGroup[] {
  const sorted = [...events].sort((a, b) => b.event_date.localeCompare(a.event_date));
  const groups = new Map<string, TimelineEvent[]>();
  for (const event of sorted) {
    const monthKey = event.event_date.slice(0, 7);
    const list = groups.get(monthKey) ?? [];
    list.push(event);
    groups.set(monthKey, list);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([monthKey, monthEvents]) => ({
      monthKey,
      monthLabel: formatMonthLabel(monthKey),
      events: monthEvents,
    }));
}
