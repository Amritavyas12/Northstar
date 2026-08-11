import type { ScoreCategory } from "@/data/types/scoring";

export type { ScoreCategory };

export type ScorePolarity = "attention" | "opportunity";

export function deriveScoreCategory(score: number, polarity: ScorePolarity): ScoreCategory {
  const bounded = Math.max(0, Math.min(100, score));
  if (bounded >= 67) {
    return polarity === "opportunity" ? "Positive" : "High";
  }
  if (bounded >= 34) {
    return "Moderate";
  }
  return "Low";
}
