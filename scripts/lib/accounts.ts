import { chance, clamp, randomFloat, randomInt, randomLognormal, roundTo, takeDistinct, weightedPick, type Rng } from "./prng";
import { AUM_TIERS, SEGMENT_BANDS, type CohortId } from "./constants";
import type { AccountType, HouseholdSegment } from "@/data/types/household";

const ACCOUNT_TYPE_POOL: readonly AccountType[] = [
  "TaxableIndividual",
  "TaxableJoint",
  "TraditionalIRA",
  "RothIRA",
  "Employer401k",
  "Trust",
  "EducationSavings",
];

export interface AccountProfile {
  aumTotal: number;
  householdSegment: HouseholdSegment;
  numberOfAccounts: number;
  accountTypesHeld: AccountType[];
  concentrationFlag: boolean;
  largestPositionPercentOfPortfolio: number;
  heldAway401kEstimate: number;
  heldAwayIraEstimate: number;
  heldAwayBrokerageEstimate: number;
  heldAwayCashEstimate: number;
  /*
    True when the household is deliberately built as a Roth heavy exception
    to correlation rule 1: past 72 but not subject to RMD, because the
    accounts on file carry no lifetime distribution requirement.
  */
  rothHeavyRmdException: boolean;
}

function sampleAumTotal(rng: Rng): number {
  const tier = weightedPick(
    rng,
    AUM_TIERS.map((t) => ({ value: t, weight: t.weight })),
  );
  const raw = randomLognormal(rng, tier.mu, tier.sigma);
  return roundTo(clamp(raw, tier.min, tier.max), -2);
}

function deriveSegment(aumTotal: number): HouseholdSegment {
  if (aumTotal < SEGMENT_BANDS.Emerging.max) return "Emerging";
  if (aumTotal < SEGMENT_BANDS.Established.max) return "Established";
  if (aumTotal < SEGMENT_BANDS.Affluent.max) return "Affluent";
  if (aumTotal < SEGMENT_BANDS.HighNetWorth.max) return "HighNetWorth";
  return "UltraHighNetWorth";
}

function pickNumberOfAccounts(rng: Rng, segment: HouseholdSegment): number {
  switch (segment) {
    case "Emerging":
      return randomInt(rng, 1, 2);
    case "Established":
      return randomInt(rng, 1, 3);
    case "Affluent":
      return randomInt(rng, 2, 4);
    case "HighNetWorth":
      return randomInt(rng, 3, 6);
    default:
      return randomInt(rng, 4, 7);
  }
}

export function generateAccountProfile(rng: Rng, cohortId: CohortId, primaryClientAge: number): AccountProfile {
  const aumTotal = sampleAumTotal(rng);
  const householdSegment = deriveSegment(aumTotal);
  const numberOfAccounts = pickNumberOfAccounts(rng, householdSegment);
  const accountTypesHeld = takeDistinct(rng, ACCOUNT_TYPE_POOL, Math.min(numberOfAccounts, ACCOUNT_TYPE_POOL.length));

  /*
    Correlation rule 1 exception: a Roth heavy household past 72 does not
    carry an RMD requirement. Reserve a slice of the older population for
    this, and make their account mix actually justify it rather than just
    flipping a flag with no supporting fields.
  */
  const rothHeavyRmdException = primaryClientAge > 72 && chance(rng, 0.05);
  if (rothHeavyRmdException) {
    accountTypesHeld.splice(0, accountTypesHeld.length, "RothIRA", "TaxableIndividual");
  }

  const fewAccountConcentrationBoost = householdSegment === "Emerging" && numberOfAccounts <= 1;
  const largestPositionPercentOfPortfolio = roundTo(
    fewAccountConcentrationBoost
      ? randomFloat(rng, 18, 42)
      : randomFloat(rng, 4, 22),
    1,
  );
  const concentrationFlag = largestPositionPercentOfPortfolio > 25;

  let heldAway401kEstimate = roundTo(aumTotal * randomFloat(rng, 0, 0.1), -2);
  let heldAwayIraEstimate = roundTo(aumTotal * randomFloat(rng, 0, 0.06), -2);
  const heldAwayBrokerageEstimate = roundTo(aumTotal * randomFloat(rng, 0, 0.04), -2);
  const heldAwayCashEstimate = roundTo(aumTotal * randomFloat(rng, 0, 0.03), -2);

  if (cohortId === "approaching_retirement") {
    heldAway401kEstimate = roundTo(aumTotal * randomFloat(rng, 0.15, 0.45), -2);
  }

  if (cohortId === "held_away_rollover") {
    const combinedTarget = aumTotal * randomFloat(rng, 0.4, 0.75);
    heldAway401kEstimate = roundTo(combinedTarget * randomFloat(rng, 0.6, 0.85), -2);
    heldAwayIraEstimate = roundTo(combinedTarget - heldAway401kEstimate, -2);
  }

  return {
    aumTotal,
    householdSegment,
    numberOfAccounts,
    accountTypesHeld,
    concentrationFlag,
    largestPositionPercentOfPortfolio,
    heldAway401kEstimate,
    heldAwayIraEstimate,
    heldAwayBrokerageEstimate,
    heldAwayCashEstimate,
    rothHeavyRmdException,
  };
}
