import { randomFloat, roundTo, type Rng } from "./prng";
import { REFERENCE_DATE, toIsoDate } from "./dateUtils";

/*
  Simulated evaluation metrics for the three models. These are generated,
  not measured. This prototype has no production traffic and no labeled
  outcomes, so there is nothing real to compute precision or recall
  against. Every surface that renders these numbers is required to say so.

  The distribution buckets are real in one sense: they are the actual
  count of households whose score fell in each band, passed in by the seed
  script from the scored dataset. Only the evaluation metrics themselves
  are invented.
*/
export interface DistributionBucket {
  band: string;
  count: number;
}

export interface ModelMonitoringEntry {
  model_id: string;
  model_label: string;
  model_version: string;
  last_evaluated: string;
  simulated: true;
  precision: number;
  recall: number;
  auc: number;
  calibration_score: number;
  drift_status: "Stable" | "Watch" | "Elevated";
  distribution: DistributionBucket[];
}

export interface MonitoringMetricsFile {
  disclaimer: string;
  generated_at: string;
  models: ModelMonitoringEntry[];
}

const DRIFT_BY_INDEX: ModelMonitoringEntry["drift_status"][] = ["Stable", "Watch", "Stable"];

export function buildMonitoringMetrics(
  rng: Rng,
  models: { modelId: string; modelLabel: string; modelVersion: string; distribution: DistributionBucket[] }[],
): MonitoringMetricsFile {
  return {
    disclaimer:
      "Simulated prototype monitoring metrics. These numbers are generated for demonstration and do not describe any measured production performance.",
    generated_at: toIsoDate(REFERENCE_DATE),
    models: models.map((model, index) => ({
      model_id: model.modelId,
      model_label: model.modelLabel,
      model_version: model.modelVersion,
      last_evaluated: toIsoDate(REFERENCE_DATE),
      simulated: true,
      precision: roundTo(randomFloat(rng, 0.68, 0.84), 3),
      recall: roundTo(randomFloat(rng, 0.61, 0.79), 3),
      auc: roundTo(randomFloat(rng, 0.74, 0.88), 3),
      calibration_score: roundTo(randomFloat(rng, 0.82, 0.95), 3),
      drift_status: DRIFT_BY_INDEX[index % DRIFT_BY_INDEX.length],
      distribution: model.distribution,
    })),
  };
}
