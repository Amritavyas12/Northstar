/*
  Every relative field in the dataset (days since last meeting, tenure,
  months to retirement, and so on) is computed against this fixed point in
  time rather than the real current date. If generation used the real clock,
  the same seed would produce a different dataset every day, which would
  break the requirement that the same seed always produces the same output.
*/
export const REFERENCE_DATE = new Date("2026-06-30T00:00:00.000Z");

const DAY_MS = 24 * 60 * 60 * 1000;

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function subtractDays(date: Date, days: number): Date {
  return addDays(date, -days);
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
}

export function subtractMonths(date: Date, months: number): Date {
  return addMonths(date, -months);
}

export function daysBetween(earlier: Date, later: Date): number {
  return Math.round((later.getTime() - earlier.getTime()) / DAY_MS);
}

export function daysSinceReference(date: Date): number {
  return daysBetween(date, REFERENCE_DATE);
}

export function isWithinDaysOfReference(date: Date, days: number): boolean {
  const diff = daysSinceReference(date);
  return diff >= 0 && diff <= days;
}

export function startOfReferenceYear(): Date {
  return new Date(Date.UTC(REFERENCE_DATE.getUTCFullYear(), 0, 1));
}
