import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { Household } from "@/data/types/household";
import type { AdvisorAction, ModelExplanation, ModelScore, ScoredHousehold } from "@/data/types/scoring";
import { buildHouseholdInsightSummary } from "@/services/explanationService";
import { ScoreBadge } from "@/components/design/ScoreBadge";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/formatters";
import { useFeedbackStore } from "@/store/feedbackStore";
import { useAuditStore } from "@/store/auditStore";

/*
  Renders one household. This component never assumes it is one of a
  small handful, it reads only the two objects it is given and keeps its
  own expand state locally, so it works the same whether it is one of 12
  rows today or one row inside a virtualized list of hundreds later.
*/
export interface HouseholdRowProps {
  household: Household;
  scored: ScoredHousehold;
}

const FEEDBACK_ACTIONS: { action: AdvisorAction; label: string }[] = [
  { action: "MarkedUseful", label: "Useful" },
  { action: "MarkedNotUseful", label: "Not Useful" },
  { action: "ConfirmedForOutreach", label: "Contact Client" },
  { action: "Dismissed", label: "Dismiss" },
  { action: "Snoozed", label: "Snooze 7 Days" },
  { action: "CompletedConversation", label: "Already Addressed" },
];

function modelBundle(scored: ScoredHousehold, modelId: string): { score: ModelScore; explanation: ModelExplanation } {
  const bundles = [
    { score: scored.asset_movement, explanation: scored.explanations.asset_movement },
    { score: scored.engagement_priority, explanation: scored.explanations.engagement_priority },
    { score: scored.planning_opportunity, explanation: scored.explanations.planning_opportunity },
  ];
  return bundles.find((bundle) => bundle.score.model_id === modelId) ?? bundles[0];
}

export function HouseholdRow({ household, scored }: HouseholdRowProps) {
  const [expanded, setExpanded] = useState(false);
  const recordFeedback = useFeedbackStore((state) => state.recordFeedback);
  const recordAudit = useAuditStore((state) => state.recordAudit);

  const insight = buildHouseholdInsightSummary(household, scored);
  const leading = modelBundle(scored, insight.leadingModelId);

  function handleFeedback(action: AdvisorAction) {
    recordFeedback({
      household_id: household.household_id,
      household_display_name: household.household_display_name,
      model_id: leading.score.model_id,
      action,
    });
    recordAudit({
      household_id: household.household_id,
      model_id: leading.score.model_id,
      model_version: leading.score.model_version,
      score: leading.score.score,
      top_factors: leading.explanation.top_factors,
      action,
      notes: null,
    });
  }

  return (
    <div className="rounded-lg border border-slate-100 bg-white">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="flex w-full items-center gap-4 px-4 py-3 text-left"
        aria-expanded={expanded}
      >
        {expanded ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        ) : (
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
        )}

        <div className="w-48 shrink-0">
          <p className="truncate text-sm font-semibold text-navy-900">{household.household_display_name}</p>
          <p className="text-xs text-slate-500">{formatCurrency(household.aum_total)}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ScoreBadge score={scored.overall_priority_score} polarity="attention" />
          <ScoreBadge score={scored.asset_movement.score} polarity="attention" />
          <ScoreBadge score={scored.engagement_priority.score} polarity="attention" />
          <ScoreBadge score={scored.planning_opportunity.score} polarity="opportunity" />
        </div>

        <p className="min-w-0 flex-1 truncate text-sm text-slate-700">{insight.why}</p>

        <span className="shrink-0 rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-navy-900">
          {insight.suggestedConversation ? "Suggested action available" : "No action suggested"}
        </span>
      </button>

      {expanded ? (
        <div className="flex flex-col gap-4 border-t border-slate-100 px-4 py-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <SignalDetail label="Who" value={insight.who} />
            <SignalDetail label="Why" value={insight.why} />
            <SignalDetail
              label="Suggested conversation"
              value={
                insight.suggestedConversation ??
                "Nothing specific stands out right now. Continue the standard contact cadence for this household."
              }
            />
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Leading signal: {insight.leadingModelLabel}
            </span>
            <ul className="flex flex-col gap-1">
              {leading.explanation.top_factors.map((factor) => (
                <li key={factor.feature_name} className="text-sm text-slate-700">
                  {factor.narrative}
                </li>
              ))}
            </ul>
            <Link
              to={`/product/client-intelligence/${household.household_id}`}
              className="text-sm font-medium text-blue-500 hover:text-blue-600"
            >
              Why am I seeing this?
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {FEEDBACK_ACTIONS.map((item) => (
              <Button key={item.action} variant="secondary" size="sm" onClick={() => handleFeedback(item.action)}>
                {item.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SignalDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
      <p className="text-sm text-slate-700">{value}</p>
    </div>
  );
}
