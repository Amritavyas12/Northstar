import { useState } from "react";
import type { ModelExplanation, ModelScore } from "@/data/types/scoring";
import { Card } from "@/components/design/Card";
import { ScoreBadge } from "@/components/design/ScoreBadge";
import { SignalList } from "@/components/product/SignalList";
import { cn } from "@/lib/utils";

/*
  A pure display component. It receives a score and its explanation as
  props and renders them, it never fetches a household, calls a
  repository, or calls a model itself. Whatever computed the score is the
  caller's responsibility.
*/
export interface ModelCardProps {
  title: string;
  polarity: "attention" | "opportunity";
  score: ModelScore;
  explanation: ModelExplanation;
  /* Briefly ringed when a guided demo scenario points at this model. */
  highlighted?: boolean;
}

export function ModelCard({ title, polarity, score, explanation, highlighted = false }: ModelCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card
      className={cn(
        "flex flex-1 flex-col gap-4 transition-shadow",
        highlighted && "ring-2 ring-blue-500 ring-offset-2",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-navy-900">{title}</h3>
        <ScoreBadge score={score.score} polarity={polarity} />
      </div>

      <p className="text-sm text-slate-700">{explanation.summary}</p>

      <SignalList factors={explanation.top_factors} />

      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">Confidence: {score.confidence}</span>
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="text-xs font-medium text-blue-500 hover:text-blue-600"
        >
          {expanded ? "Hide the underlying feature values" : "Why am I seeing this?"}
        </button>
      </div>

      {expanded ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-500">
                <th className="py-1 pr-3 font-semibold">Feature</th>
                <th className="py-1 pr-3 font-semibold">Raw value</th>
                <th className="py-1 pr-3 font-semibold">Normalized</th>
                <th className="py-1 pr-3 font-semibold">Weight</th>
                <th className="py-1 font-semibold">Contribution</th>
              </tr>
            </thead>
            <tbody>
              {explanation.top_factors.map((factor) => (
                <tr key={factor.feature_name} className="border-t border-slate-100 text-slate-700">
                  <td className="py-1 pr-3">{factor.feature_label}</td>
                  <td className="py-1 pr-3">{factor.feature_value}</td>
                  <td className="py-1 pr-3">{factor.normalized_value.toFixed(3)}</td>
                  <td className="py-1 pr-3">{factor.weight.toFixed(3)}</td>
                  <td className="py-1">{factor.contribution_to_score.toFixed(1)} points</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}
