import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getById as getHouseholdById } from "@/data/access/householdRepository";
import { filterBy as filterTimeline } from "@/data/access/timelineRepository";
import { scoreHousehold } from "@/services/scoringService";
import { Card } from "@/components/design/Card";
import { EmptyState } from "@/components/design/EmptyState";
import { SectionHeader } from "@/components/design/SectionHeader";
import { AuditFooter } from "@/components/product/AuditFooter";
import { ConversationPanel } from "@/components/product/ConversationPanel";
import { ModelCard } from "@/components/product/ModelCard";
import { formatCurrency, formatDateLabel } from "@/lib/formatters";
import { describeTimelineEvent, groupTimelineEventsByMonth, TIMELINE_EVENT_ICONS } from "@/lib/timelineFormatting";

const RETIREMENT_STATUS_LABELS: Record<string, string> = {
  NotRetired: "Not retired",
  SemiRetired: "Semi retired",
  Retired: "Retired",
};

function formatTenure(tenureMonths: number): string {
  const years = Math.floor(tenureMonths / 12);
  const months = tenureMonths % 12;
  if (years === 0) return `${months} months`;
  if (months === 0) return `${years} years`;
  return `${years} years, ${months} months`;
}

const HIGHLIGHT_DURATION_MS = 4000;

export function ClientIntelligencePage() {
  const { householdId } = useParams<{ householdId: string }>();
  const [searchParams] = useSearchParams();
  const requestedHighlight = searchParams.get("highlight");
  const [highlightModelId, setHighlightModelId] = useState<string | null>(requestedHighlight);

  /*
    A guided demo scenario rings the model that drove it, then releases the
    ring so the page settles back into its normal reading state.
  */
  useEffect(() => {
    setHighlightModelId(requestedHighlight);
    if (!requestedHighlight) return;
    const timer = setTimeout(() => setHighlightModelId(null), HIGHLIGHT_DURATION_MS);
    return () => clearTimeout(timer);
  }, [requestedHighlight, householdId]);

  if (!householdId) {
    return (
      <EmptyState
        title="Select a household"
        description="Open Client Intelligence from a household row in Book of Business or Practice Intelligence."
        action={
          <Link to="/product/book-of-business" className="text-sm font-medium text-blue-500 hover:text-blue-600">
            Go to Book of Business
          </Link>
        }
      />
    );
  }

  const household = getHouseholdById(householdId);

  if (!household) {
    return (
      <EmptyState
        title="Household not found"
        description="This household id does not match anything in the current dataset."
        action={
          <Link to="/product/book-of-business" className="text-sm font-medium text-blue-500 hover:text-blue-600">
            Go to Book of Business
          </Link>
        }
      />
    );
  }

  const timeline = filterTimeline((event) => event.household_id === householdId);
  const scored = scoreHousehold(household, timeline);
  const monthGroups = groupTimelineEventsByMonth(timeline);
  const externalAssetsEstimate =
    household.held_away_401k_estimate +
    household.held_away_ira_estimate +
    household.held_away_brokerage_estimate +
    household.held_away_cash_estimate;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title={household.household_display_name}
        description={`Household id ${household.household_id}, ${household.household_segment} segment`}
      />

      <Card className="flex flex-col gap-4">
        <SectionHeader title="Relationship overview" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="Ages"
            value={
              household.secondary_client_age !== null
                ? `${household.primary_client_age} and ${household.secondary_client_age}`
                : `${household.primary_client_age}`
            }
          />
          <Field label="Tenure" value={formatTenure(household.tenure_months)} />
          <Field label="Assets under management" value={formatCurrency(household.aum_total)} />
          <Field label="External assets estimate" value={formatCurrency(externalAssetsEstimate)} />
          <Field label="Annual household income estimate" value={formatCurrency(household.annual_income_estimate)} />
          <Field label="Retirement status" value={RETIREMENT_STATUS_LABELS[household.retirement_status]} />
          <Field label="Last advisor meeting" value={`${household.days_since_last_meeting} days ago`} />
          <Field
            label="Last financial review"
            value={
              household.last_financial_review_date
                ? formatDateLabel(household.last_financial_review_date)
                : "No review on file"
            }
          />
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <SectionHeader title="AI intelligence" description="Every score below is computed by scoringService, never hardcoded." />
        <div className="grid gap-4 lg:grid-cols-3">
          <ModelCard
            title="Asset Movement"
            polarity="attention"
            score={scored.asset_movement}
            explanation={scored.explanations.asset_movement}
            highlighted={highlightModelId === scored.asset_movement.model_id}
          />
          <ModelCard
            title="Engagement Priority"
            polarity="attention"
            score={scored.engagement_priority}
            explanation={scored.explanations.engagement_priority}
            highlighted={highlightModelId === scored.engagement_priority.model_id}
          />
          <ModelCard
            title="Planning Opportunity"
            polarity="opportunity"
            score={scored.planning_opportunity}
            explanation={scored.explanations.planning_opportunity}
            highlighted={highlightModelId === scored.planning_opportunity.model_id}
          />
        </div>
      </div>

      <Card className="flex flex-col gap-4">
        <SectionHeader title="Relationship timeline" description="Most recent activity first, grouped by month." />
        {monthGroups.length === 0 ? (
          <EmptyState title="No activity on file" description="This household has no recorded timeline events yet." />
        ) : (
          <div className="flex flex-col gap-6">
            {monthGroups.map((group) => (
              <div key={group.monthKey} className="flex flex-col gap-3">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{group.monthLabel}</h4>
                <ul className="flex flex-col gap-3">
                  {group.events.map((event) => {
                    const Icon = TIMELINE_EVENT_ICONS[event.type];
                    return (
                      <li key={event.event_id} className="flex items-start gap-3">
                        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" aria-hidden="true" />
                        <div className="flex flex-col">
                          <span className="text-sm text-slate-700">{describeTimelineEvent(event)}</span>
                          <span className="text-xs text-slate-500">{formatDateLabel(event.event_date)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConversationPanel household={household} scored={scored} />

      <AuditFooter
        householdId={household.household_id}
        modelVersions={[
          { label: "Asset movement", version: scored.asset_movement.model_version },
          { label: "Engagement priority", version: scored.engagement_priority.model_version },
          { label: "Planning opportunity", version: scored.planning_opportunity.model_version },
        ]}
      />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <span className="text-sm text-navy-900">{value}</span>
    </div>
  );
}
