import { useMemo, useState } from "react";
import { getAll as getAllHouseholds, getById } from "@/data/access/householdRepository";
import { filterBy as filterTimeline } from "@/data/access/timelineRepository";
import { scoreHousehold } from "@/services/scoringService";
import { PRIORITY_TRIGGER_CATALOG, PRIORITY_WEIGHTS } from "@/services/prioritizationService";
import { MODEL_DOCS, getModelDoc } from "@/lib/modelCatalog";
import { Card } from "@/components/design/Card";
import { ScoreBadge } from "@/components/design/ScoreBadge";
import { SectionHeader } from "@/components/design/SectionHeader";
import { SegmentedControl } from "@/components/design/SegmentedControl";
import { SelectField } from "@/components/design/SelectField";
import { ToggleField } from "@/components/design/ToggleField";
import { EmptyState } from "@/components/design/EmptyState";
import { roundTo } from "@/lib/formatters";

export function ModelExplorerPage() {
  const [modelId, setModelId] = useState(MODEL_DOCS[0].id);
  const [showTechnical, setShowTechnical] = useState(false);

  const demoHouseholds = useMemo(() => getAllHouseholds().filter((household) => household.demo_scenario_tag !== null), []);
  const [exampleHouseholdId, setExampleHouseholdId] = useState(demoHouseholds[0]?.household_id ?? "");

  const doc = getModelDoc(modelId);

  const example = useMemo(() => {
    const household = getById(exampleHouseholdId);
    if (!household) return null;
    const timeline = filterTimeline((event) => event.household_id === household.household_id);
    /*
      Recomputed live from the chosen household on every render of this
      page, so the walkthrough can never show a value that has drifted
      away from what the model would produce right now.
    */
    return {
      household,
      features: doc.computeFeatures(household, timeline),
      scored: scoreHousehold(household, timeline),
    };
  }, [exampleHouseholdId, doc]);

  const exampleScore =
    example === null
      ? null
      : doc.id === MODEL_DOCS[0].id
        ? example.scored.asset_movement
        : doc.id === MODEL_DOCS[1].id
          ? example.scored.engagement_priority
          : example.scored.planning_opportunity;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="Model Explorer"
        description="What each model reads, how it turns those values into a score, and where it should not be trusted."
        actions={
          <SegmentedControl
            ariaLabel="Select a model"
            value={modelId}
            onChange={setModelId}
            options={MODEL_DOCS.map((entry) => ({ value: entry.id, label: entry.label }))}
          />
        }
      />

      <Card className="flex flex-col gap-2">
        <h3 className="text-base font-semibold text-navy-900">Purpose</h3>
        <p className="text-sm text-slate-700">{doc.purpose}</p>
        <p className="text-xs text-slate-500">
          Model id {doc.id}, version {doc.version}.
        </p>
      </Card>

      <Card className="flex flex-col gap-4">
        <SectionHeader
          title="Input features"
          description="Weights are read directly from the same record the model uses at scoring time."
          actions={
            <div className="w-64">
              <ToggleField label="Show technical details" value={showTechnical} onChange={setShowTechnical} />
            </div>
          }
        />
        {showTechnical ? (
          <div className="flex flex-col gap-2">
            <SelectField
              label="Example household for the technical columns"
              value={exampleHouseholdId}
              onChange={setExampleHouseholdId}
              options={demoHouseholds.map((household) => ({
                value: household.household_id,
                label: household.household_display_name,
              }))}
            />
          </div>
        ) : null}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Feature</th>
                <th className="px-3 py-2">Description</th>
                <th className="px-3 py-2">Direction</th>
                <th className="px-3 py-2">Weight</th>
                <th className="px-3 py-2">Source</th>
                {showTechnical ? (
                  <>
                    <th className="px-3 py-2">Raw value</th>
                    <th className="px-3 py-2">Normalized</th>
                    <th className="px-3 py-2">Contribution</th>
                  </>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {doc.features.map((feature) => {
                const weightEntry = doc.weights[feature.key];
                const computed = example?.features.find((entry) => entry.key === feature.key);
                return (
                  <tr key={feature.key} className="border-b border-slate-50 align-top last:border-b-0">
                    <td className="px-3 py-2 font-medium text-navy-900">{weightEntry?.label ?? feature.key}</td>
                    <td className="px-3 py-2 text-slate-700">{feature.description}</td>
                    <td className="px-3 py-2 text-slate-700">{feature.direction}</td>
                    <td className="px-3 py-2 text-slate-700">
                      {weightEntry ? weightEntry.weight.toFixed(2) : "Fixed adjustment"}
                    </td>
                    <td className="px-3 py-2 text-slate-500">{feature.source}</td>
                    {showTechnical ? (
                      <>
                        <td className="px-3 py-2 text-slate-700">
                          {computed ? computed.rawValueDisplay : "Not active for this household"}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {computed ? roundTo(computed.normalizedValue, 3).toFixed(3) : "Not applicable"}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {computed ? `${roundTo(computed.contributionPoints, 1).toFixed(1)} points` : "0.0 points"}
                        </td>
                      </>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-navy-900">Score calculation</h3>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            {doc.formulaPlainEnglish.map((step) => (
              <li key={step} className="text-sm text-slate-700">
                {step}
              </li>
            ))}
          </ol>
        </Card>

        <Card className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-navy-900">Thresholds</h3>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2">Band</th>
                <th className="py-2">Score range</th>
              </tr>
            </thead>
            <tbody>
              {doc.thresholds.map((threshold) => (
                <tr key={threshold.band} className="border-b border-slate-50 last:border-b-0">
                  <td className="py-2 font-medium text-navy-900">{threshold.band}</td>
                  <td className="py-2 text-slate-700">{threshold.range}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <SectionHeader
          title="Example prediction"
          description="Recomputed live from the selected household, so this walkthrough is never stale."
          actions={
            <div className="w-72">
              <SelectField
                label="Household"
                value={exampleHouseholdId}
                onChange={setExampleHouseholdId}
                options={demoHouseholds.map((household) => ({
                  value: household.household_id,
                  label: household.household_display_name,
                }))}
              />
            </div>
          }
        />
        {example === null || exampleScore === null ? (
          <EmptyState title="No example available" description="Select a demo household to walk through a calculation." />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-navy-900">{example.household.household_display_name}</span>
              <ScoreBadge score={exampleScore.score} polarity={doc.polarity} />
              <span className="text-xs text-slate-500">Confidence: {exampleScore.confidence}</span>
            </div>
            <ol className="flex list-decimal flex-col gap-1 pl-5">
              {example.features.map((feature) => (
                <li key={feature.key} className="text-sm text-slate-700">
                  {feature.label} reads {feature.rawValueDisplay} which normalizes to{" "}
                  {roundTo(feature.normalizedValue, 3).toFixed(3)}, multiplied by a weight of{" "}
                  {feature.weight.toFixed(2)}, contributing {roundTo(feature.contributionPoints, 1).toFixed(1)} points.
                </li>
              ))}
            </ol>
            <p className="text-sm text-slate-700">
              Renormalizing over the features that applied and clipping to the 0 to 100 range produces a final score of{" "}
              {exampleScore.score}, which falls in the {exampleScore.category} band.
            </p>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-navy-900">Limitations</h3>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {doc.limitations.map((limitation) => (
              <li key={limitation} className="text-sm text-slate-700">
                {limitation}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-navy-900">Human in the loop controls</h3>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {doc.humanInTheLoop.map((control) => (
              <li key={control} className="text-sm text-slate-700">
                {control}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <SectionHeader
          title="Prioritization logic"
          description="How the three model scores combine into the single number the household queue is ranked by."
        />
        <p className="text-sm text-slate-700">
          Overall priority starts as a weighted blend: {Math.round(PRIORITY_WEIGHTS.assetMovement * 100)} percent asset
          movement, {Math.round(PRIORITY_WEIGHTS.engagementPriority * 100)} percent engagement priority, and{" "}
          {Math.round(PRIORITY_WEIGHTS.planningOpportunity * 100)} percent planning opportunity. A small set of business
          triggers can then add a bounded uplift on top of that blend. Every trigger that fires is shown by name
          alongside the score, so an uplift never happens silently.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-3 py-2">Trigger</th>
                <th className="px-3 py-2">Rule</th>
                <th className="px-3 py-2">Uplift</th>
              </tr>
            </thead>
            <tbody>
              {PRIORITY_TRIGGER_CATALOG.map((trigger) => (
                <tr key={trigger.triggerId} className="border-b border-slate-50 align-top last:border-b-0">
                  <td className="px-3 py-2 font-medium text-navy-900">{trigger.label}</td>
                  <td className="px-3 py-2 text-slate-700">{trigger.rule}</td>
                  <td className="px-3 py-2 text-slate-700">plus {trigger.upliftPoints} points</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
