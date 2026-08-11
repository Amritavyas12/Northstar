/*
  Deterministic synthetic data generator for Practice Intelligence.

  Running `pnpm seed` writes three files under src/data/generated:
  households.json, timelines.json, and firmMetadata.json. The same seed
  always produces byte identical output, because every random draw in this
  pipeline goes through a single seedrandom instance in a fixed order, and
  every relative date is computed against a fixed reference date rather
  than the real clock. Pass a different seed with --seed=<value> to stress
  test the generator against a different random sequence.

  Read docs/cohorts.md and docs/correlations.md before changing the
  behavior in scripts/lib. Those two documents are the specification this
  script implements, not the other way around.
*/
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRng } from "./lib/prng";
import { COHORT_DEFINITIONS, DEFAULT_SEED, TOTAL_HOUSEHOLDS } from "./lib/constants";
import { buildHousehold, type BuiltHousehold } from "./lib/householdBuilder";
import { generateDemoScenarios } from "./lib/demoScenarios";
import { buildFirmMetadata } from "./lib/firmMetadata";
import { buildMonitoringMetrics, type DistributionBucket } from "./lib/monitoringMetrics";
import { scoreHousehold } from "@/services/scoringService";
import type { Household } from "@/data/types/household";
import type { TimelineEvent } from "@/data/types/timeline";

export { DEFAULT_SEED };

function parseSeedArg(argv: readonly string[]): string {
  const eqArg = argv.find((a) => a.startsWith("--seed="));
  if (eqArg) return eqArg.slice("--seed=".length);
  const flagIndex = argv.indexOf("--seed");
  if (flagIndex !== -1 && argv[flagIndex + 1]) return argv[flagIndex + 1];
  return DEFAULT_SEED;
}

export function generateDataset(seed: string): {
  households: Household[];
  timelines: TimelineEvent[];
  seedUsed: string;
  /* Returned so the caller can keep drawing from the same deterministic sequence. */
  rng: ReturnType<typeof createRng>;
} {
  const rng = createRng(seed);

  const built: BuiltHousehold[] = [];

  const demoHouseholds = generateDemoScenarios(rng);
  built.push(...demoHouseholds);

  const demoCountByCohort = new Map<string, number>();
  for (const demo of demoHouseholds) {
    const cohortId = demo.household.cohort_id;
    demoCountByCohort.set(cohortId, (demoCountByCohort.get(cohortId) ?? 0) + 1);
  }

  let sequence = 1;
  for (const cohort of COHORT_DEFINITIONS) {
    const alreadyPlaced = demoCountByCohort.get(cohort.id) ?? 0;
    const proceduralCount = Math.max(0, cohort.targetCount - alreadyPlaced);
    for (let i = 0; i < proceduralCount; i += 1) {
      const householdId = `hh_${String(sequence).padStart(4, "0")}`;
      sequence += 1;
      built.push(
        buildHousehold(rng, cohort.id, {
          householdId,
          demoScenarioTag: null,
        }),
      );
    }
  }

  const households = built.map((b) => b.household);
  const timelines = built.flatMap((b) => b.timeline);

  return { households, timelines, seedUsed: seed, rng };
}

const HISTOGRAM_BANDS = [
  { band: "0 to 9", min: 0, max: 9 },
  { band: "10 to 19", min: 10, max: 19 },
  { band: "20 to 29", min: 20, max: 29 },
  { band: "30 to 39", min: 30, max: 39 },
  { band: "40 to 49", min: 40, max: 49 },
  { band: "50 to 59", min: 50, max: 59 },
  { band: "60 to 69", min: 60, max: 69 },
  { band: "70 to 79", min: 70, max: 79 },
  { band: "80 to 89", min: 80, max: 89 },
  { band: "90 to 100", min: 90, max: 100 },
];

function toHistogram(scores: readonly number[]): DistributionBucket[] {
  return HISTOGRAM_BANDS.map((band) => ({
    band: band.band,
    count: scores.filter((score) => score >= band.min && score <= band.max).length,
  }));
}

/*
  The histogram buckets are the real distribution of scores this dataset
  produces. The precision, recall, AUC, and calibration figures alongside
  them are invented, because this prototype has no labeled outcomes to
  measure against, which is why the file carries a disclaimer and every
  surface that renders it repeats that disclaimer.
*/
function buildMonitoringFile(households: readonly Household[], timelines: readonly TimelineEvent[], rng: ReturnType<typeof createRng>) {
  const timelineByHousehold = new Map<string, TimelineEvent[]>();
  for (const event of timelines) {
    const list = timelineByHousehold.get(event.household_id) ?? [];
    list.push(event);
    timelineByHousehold.set(event.household_id, list);
  }

  const assetScores: number[] = [];
  const engagementScores: number[] = [];
  const planningScores: number[] = [];
  let assetVersion = "1.0.0";
  let engagementVersion = "1.0.0";
  let planningVersion = "1.0.0";
  let assetId = "assetMovementModel";
  let engagementId = "engagementPriorityModel";
  let planningId = "planningOpportunityModel";

  for (const household of households) {
    const scored = scoreHousehold(household, timelineByHousehold.get(household.household_id) ?? []);
    assetScores.push(scored.asset_movement.score);
    engagementScores.push(scored.engagement_priority.score);
    planningScores.push(scored.planning_opportunity.score);
    assetVersion = scored.asset_movement.model_version;
    engagementVersion = scored.engagement_priority.model_version;
    planningVersion = scored.planning_opportunity.model_version;
    assetId = scored.asset_movement.model_id;
    engagementId = scored.engagement_priority.model_id;
    planningId = scored.planning_opportunity.model_id;
  }

  return buildMonitoringMetrics(rng, [
    {
      modelId: assetId,
      modelLabel: "Asset Movement",
      modelVersion: assetVersion,
      distribution: toHistogram(assetScores),
    },
    {
      modelId: engagementId,
      modelLabel: "Engagement Priority",
      modelVersion: engagementVersion,
      distribution: toHistogram(engagementScores),
    },
    {
      modelId: planningId,
      modelLabel: "Planning Opportunity",
      modelVersion: planningVersion,
      distribution: toHistogram(planningScores),
    },
  ]);
}

function main(): void {
  const startedAt = Date.now();
  const seed = parseSeedArg(process.argv.slice(2));

  const { households, timelines, rng } = generateDataset(seed);

  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const outputDir = path.resolve(currentDir, "..", "src", "data", "generated");
  mkdirSync(outputDir, { recursive: true });

  const firmMetadata = buildFirmMetadata(households, seed);
  const monitoringMetrics = buildMonitoringFile(households, timelines, rng);

  writeFileSync(path.join(outputDir, "households.json"), `${JSON.stringify(households, null, 2)}\n`);
  writeFileSync(path.join(outputDir, "timelines.json"), `${JSON.stringify(timelines, null, 2)}\n`);
  writeFileSync(path.join(outputDir, "firmMetadata.json"), `${JSON.stringify(firmMetadata, null, 2)}\n`);
  writeFileSync(path.join(outputDir, "monitoringMetrics.json"), `${JSON.stringify(monitoringMetrics, null, 2)}\n`);

  const elapsedMs = Date.now() - startedAt;
  console.log(`Generated ${households.length} households, ${timelines.length} timeline events, seed ${seed}, in ${elapsedMs}ms`);
  if (households.length < TOTAL_HOUSEHOLDS - 5 || households.length > TOTAL_HOUSEHOLDS + 5) {
    console.warn(`Household count ${households.length} is further from the target of ${TOTAL_HOUSEHOLDS} than expected`);
  }
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);
if (isMainModule) {
  main();
}
