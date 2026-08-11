/*
  Keep this equal to REFERENCE_DATE in scripts/lib/dateUtils.ts. The
  generated household aggregates (days_since_last_meeting,
  large_transactions_last_180_days_count, and so on) were computed against
  that fixed date rather than the real clock, so a model that scans a raw
  timeline for a recency window has to anchor on the same date. Using the
  real current date here would silently disagree with every precomputed
  aggregate on the household record.
*/
export const MODEL_REFERENCE_DATE = new Date("2026-06-30T00:00:00.000Z");

export function daysBeforeReference(isoDate: string): number {
  const eventDate = new Date(`${isoDate}T00:00:00.000Z`);
  return Math.round((MODEL_REFERENCE_DATE.getTime() - eventDate.getTime()) / 86_400_000);
}
