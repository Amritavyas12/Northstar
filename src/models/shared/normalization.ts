/*
  Shared normalization helpers. Every model turns a raw feature into a
  number between 0 and 1 before applying a weight, and every one of those
  conversions goes through one of these functions, so the same raw value
  always normalizes the same way no matter which model is asking.
*/

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* Maps value onto 0 to 1 across [min, max]. Values outside the range clamp to the nearest end. */
export function normalizeLinear(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return clamp01((value - min) / (max - min));
}

/* Same as normalizeLinear, but a smaller raw value produces a larger normalized value. */
export function normalizeInverseLinear(value: number, min: number, max: number): number {
  return 1 - normalizeLinear(value, min, max);
}

export function normalizeBoolean(value: boolean): number {
  return value ? 1 : 0;
}

/*
  A null value is treated as the least concerning end of the range, since
  there is no timeline evidence to act on, not as a missing data penalty.
*/
export function normalizeNullable<T>(value: T | null, whenPresent: (present: T) => number): number {
  return value === null ? 0 : clamp01(whenPresent(value));
}
