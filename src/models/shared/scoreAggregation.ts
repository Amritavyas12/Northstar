export interface WeightedFeatureLike {
  normalizedValue: number;
  weight: number;
  hasData: boolean;
}

/*
  Renormalizes over only the applicable features, weighted by weight, so a
  feature that does not apply to a given household, such as retirement
  proximity for someone decades from retirement, does not silently cap the
  achievable score just because that one input contributes zero. When
  every feature applies to a household this produces exactly the same
  result as a plain weighted sum, since the weights for a model are
  already designed to sum to 1.
*/
export function weightedScoreFromFeatures(features: readonly WeightedFeatureLike[]): number {
  const applicableWeight = features.reduce((sum, feature) => sum + (feature.hasData ? feature.weight : 0), 0);
  if (applicableWeight <= 0) return 0;
  const weightedSum = features.reduce((sum, feature) => sum + feature.normalizedValue * feature.weight, 0);
  return (weightedSum / applicableWeight) * 100;
}
