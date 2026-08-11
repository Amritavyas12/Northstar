import type { ConfidenceLevel } from "@/data/types/scoring";

const CATEGORY_THRESHOLDS = [0, 34, 67, 100];

/*
  Distance in points from the nearest category boundary. A score sitting
  right on a threshold is the least trustworthy classification a model can
  produce, since a small change in a single feature would flip its label.
*/
export function scoreMarginFromThresholds(score: number): number {
  return Math.min(...CATEGORY_THRESHOLDS.map((threshold) => Math.abs(score - threshold)));
}

export interface ConfidenceInput {
  /* Fraction, 0 to 1, of this model's features that had real data rather than a null fallback. */
  featureCoverage: number;
  /* Output of scoreMarginFromThresholds for this score. */
  scoreMargin: number;
}

/*
  Confidence is always one of three labels, never a number. A percentage
  here would claim a precision this prototype cannot defend.
*/
export function deriveConfidence(input: ConfidenceInput): ConfidenceLevel {
  if (input.featureCoverage >= 0.9 && input.scoreMargin >= 10) {
    return "High";
  }
  if (input.featureCoverage >= 0.7 && input.scoreMargin >= 5) {
    return "Moderate";
  }
  return "Low";
}
