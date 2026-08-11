import type { Household } from "@/data/types/household";
import type { ScoredHousehold } from "@/data/types/scoring";
import { Card } from "@/components/design/Card";
import { SectionHeader } from "@/components/design/SectionHeader";
import { EmptyState } from "@/components/design/EmptyState";
import { buildConversationGuide } from "@/services/explanationService";

export interface ConversationPanelProps {
  household: Household;
  scored: ScoredHousehold;
}

/*
  A rule based composition across all three model outputs. This panel
  never issues a trading directive, it only names factors worth raising in
  conversation, and it always carries the disclaimer, since a person, not
  this panel, decides what to do next.
*/
export function ConversationPanel({ household, scored }: ConversationPanelProps) {
  const lines = buildConversationGuide(scored);

  return (
    <Card className="flex flex-col gap-3">
      <SectionHeader title="Suggested conversation" description={`For ${household.household_display_name}`} />

      {lines.length === 0 ? (
        <EmptyState
          title="Nothing specific stands out"
          description="No model cleared its threshold for this household. Continue the standard contact cadence."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {lines.map((line) => (
            <li key={line.modelId} className="text-sm text-slate-700">
              <span className="font-semibold text-navy-900">{line.modelLabel}: </span>
              {line.line}
            </li>
          ))}
        </ul>
      )}

      <p className="border-t border-slate-100 pt-3 text-xs text-slate-500">
        AI generated insight for advisor consideration. Review client information before taking action.
      </p>
    </Card>
  );
}
