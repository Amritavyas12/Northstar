import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { deriveScoreCategory, type ScoreCategory, type ScorePolarity } from "@/lib/scoreCategory";

export interface ScoreBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  score: number;
  polarity?: ScorePolarity;
}

const categoryClasses: Record<ScoreCategory, string> = {
  Low: "bg-status-low-surface text-status-low-text",
  Moderate: "bg-status-moderate-surface text-status-moderate-text",
  High: "bg-status-high-surface text-status-high-text",
  Positive: "bg-status-positive-surface text-status-positive-text",
};

/*
  Accepts only a raw score. The category and label are always derived from
  that score, never passed in separately, so a caller cannot show a label
  that disagrees with the number behind it.
*/
export function ScoreBadge({ score, polarity = "attention", className, ...props }: ScoreBadgeProps) {
  const bounded = Math.max(0, Math.min(100, Math.round(score)));
  const category = deriveScoreCategory(bounded, polarity);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium",
        categoryClasses[category],
        className,
      )}
      {...props}
    >
      <span>{bounded}</span>
      <span>{category}</span>
    </span>
  );
}
