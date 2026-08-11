import type { TopFactor } from "@/data/types/scoring";
import { EmptyState } from "@/components/design/EmptyState";

export interface SignalListProps {
  factors: TopFactor[];
}

/*
  Renders the top contributing factors behind a score. Used inside
  ModelCard, but kept as its own component since a factor list is a
  reasonable thing to show anywhere a model's signals need to appear.
*/
export function SignalList({ factors }: SignalListProps) {
  if (factors.length === 0) {
    return (
      <EmptyState
        title="No contributing factors"
        description="This model did not find a feature worth calling out for this household."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {factors.map((factor) => (
        <li key={factor.feature_name} className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-navy-900">{factor.feature_label}</span>
            <span className="text-xs text-slate-500">{factor.contribution_weight}</span>
          </div>
          <p className="text-xs text-slate-500">{factor.narrative}</p>
        </li>
      ))}
    </ul>
  );
}
