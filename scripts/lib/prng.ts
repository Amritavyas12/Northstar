import seedrandom from "seedrandom";

/*
  A single rng instance is threaded through the entire generation run. Every
  draw goes through one of the helpers below, in a fixed call order, so the
  same seed always produces the same sequence of values and therefore the
  same dataset.
*/
export type Rng = () => number;

export function createRng(seed: string): Rng {
  return seedrandom(seed);
}

export function randomInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function randomFloat(rng: Rng, min: number, max: number): number {
  return rng() * (max - min) + min;
}

export function chance(rng: Rng, probability: number): boolean {
  return rng() < probability;
}

export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error("Cannot pick from an empty list");
  }
  return items[randomInt(rng, 0, items.length - 1)];
}

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(rng, 0, i);
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function takeDistinct<T>(rng: Rng, items: readonly T[], count: number): T[] {
  return shuffle(rng, items).slice(0, Math.min(count, items.length));
}

export interface WeightedOption<T> {
  value: T;
  weight: number;
}

export function weightedPick<T>(rng: Rng, options: readonly WeightedOption<T>[]): T {
  const total = options.reduce((sum, option) => sum + option.weight, 0);
  let roll = rng() * total;
  for (const option of options) {
    roll -= option.weight;
    if (roll <= 0) {
      return option.value;
    }
  }
  return options[options.length - 1].value;
}

/*
  A lognormal draw using a Box Muller transform for the underlying normal
  sample. mu and sigma describe the normal distribution in log space, so the
  median of the resulting distribution is exp(mu).
*/
export function randomLognormal(rng: Rng, mu: number, sigma: number): number {
  const u1 = Math.max(rng(), Number.EPSILON);
  const u2 = rng();
  const standardNormal = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.exp(mu + sigma * standardNormal);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function roundTo(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}
