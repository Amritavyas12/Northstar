import { useEffect, useMemo, useState } from "react";
import { getAll as getAllHouseholds, getById } from "@/data/access/householdRepository";
import { filterBy as filterTimeline } from "@/data/access/timelineRepository";
import { scoreHousehold } from "@/services/scoringService";
import { applyScenario, deriveScenarioInputs, type ScenarioInputs } from "@/lib/scenario";
import type { TopFactor } from "@/data/types/scoring";
import { Card } from "@/components/design/Card";
import { EmptyState } from "@/components/design/EmptyState";
import { SectionHeader } from "@/components/design/SectionHeader";
import { SelectField } from "@/components/design/SelectField";
import { SliderField } from "@/components/design/SliderField";
import { StepperField } from "@/components/design/StepperField";
import { ToggleField } from "@/components/design/ToggleField";
import { Button } from "@/components/ui/Button";
import { ConversationPanel } from "@/components/product/ConversationPanel";
import { ModelCard } from "@/components/product/ModelCard";
import { ScoreDeltaRow } from "@/components/product/ScoreDeltaRow";
import { SignalList } from "@/components/product/SignalList";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useSimulationStore } from "@/store/simulationStore";
import { formatCurrency } from "@/lib/formatters";

const DEFAULT_HOUSEHOLD_ID = "hh_demo_williams";
const RECOMPUTE_DEBOUNCE_MS = 100;

function currencyStep(maximum: number): number {
  return Math.max(500, Math.round(maximum / 200 / 500) * 500);
}

export function WhatIfSimulatorPage() {
  const households = useMemo(() => getAllHouseholds(), []);
  const [householdId, setHouseholdId] = useState(DEFAULT_HOUSEHOLD_ID);

  const baseline = useMemo(() => {
    const household = getById(householdId) ?? getById(DEFAULT_HOUSEHOLD_ID);
    if (!household) return null;
    const timeline = filterTimeline((event) => event.household_id === household.household_id);
    return { household, timeline, scored: scoreHousehold(household, timeline) };
  }, [householdId]);

  const baselineInputs = useMemo(
    () => (baseline ? deriveScenarioInputs(baseline.household, baseline.timeline) : null),
    [baseline],
  );

  const [inputs, setInputs] = useState<ScenarioInputs | null>(baselineInputs);

  /*
    When the advisor picks a different household the controls reset to that
    household's own baseline, otherwise one household's slider positions
    would leak onto another.
  */
  useEffect(() => {
    setInputs(baselineInputs);
  }, [baselineInputs]);

  const debouncedInputs = useDebouncedValue(inputs, RECOMPUTE_DEBOUNCE_MS);

  const simulated = useMemo(() => {
    if (!baseline || !debouncedInputs) return null;
    const working = applyScenario(baseline.household, baseline.timeline, debouncedInputs);
    return { working, scored: scoreHousehold(working.household, working.timeline) };
  }, [baseline, debouncedInputs]);

  const savedScenarios = useSimulationStore((state) => state.scenarios);
  const saveScenario = useSimulationStore((state) => state.saveScenario);
  const [loadSelection, setLoadSelection] = useState("");

  if (!baseline || !baselineInputs || !inputs || !simulated) {
    return <EmptyState title="No household selected" description="Pick a household to begin a scenario." />;
  }

  const aum = baseline.household.aum_total;
  const currencyMax = Math.max(250_000, Math.round(aum * 0.6));

  function update<K extends keyof ScenarioInputs>(key: K, value: ScenarioInputs[K]) {
    setInputs((previous) => (previous ? { ...previous, [key]: value } : previous));
  }

  const scenariosForHousehold = savedScenarios.filter((scenario) => scenario.household_id === householdId);

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="What If Simulator"
        description="Adjust a feature value and watch every score recompute from that value. Nothing here changes the underlying client record."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setInputs(baselineInputs)}>
              Reset Scenario
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                saveScenario({
                  name: `Scenario ${scenariosForHousehold.length + 1}`,
                  household_id: householdId,
                  inputs,
                })
              }
            >
              Save Scenario
            </Button>
          </div>
        }
      />

      <Card className="flex flex-wrap items-end gap-4">
        <SelectField
          label="Household"
          value={householdId}
          onChange={setHouseholdId}
          options={households.map((household) => ({
            value: household.household_id,
            label: household.household_display_name,
          }))}
        />
        <SelectField
          label="Load a saved scenario"
          value={loadSelection}
          onChange={(value) => {
            setLoadSelection(value);
            const found = savedScenarios.find((scenario) => scenario.scenario_id === value);
            if (found) setInputs(found.inputs);
          }}
          options={[
            { value: "", label: scenariosForHousehold.length === 0 ? "No saved scenarios yet" : "Select a scenario" },
            ...scenariosForHousehold.map((scenario) => ({ value: scenario.scenario_id, label: scenario.name })),
          ]}
        />
      </Card>

      <div className="grid gap-4 xl:grid-cols-[20rem_1fr_18rem]">
        <Card className="flex flex-col gap-4">
          <h3 className="text-base font-semibold text-navy-900">Scenario inputs</h3>

          <SliderField
            label="Recent withdrawals, last 30 days"
            value={inputs.recentWithdrawals30Day}
            min={0}
            max={currencyMax}
            step={currencyStep(currencyMax)}
            onChange={(value) =>
              setInputs((previous) =>
                previous
                  ? {
                      ...previous,
                      recentWithdrawals30Day: value,
                      recentWithdrawals90Day: Math.max(previous.recentWithdrawals90Day, value),
                    }
                  : previous,
              )
            }
            formatValue={formatCurrency}
          />
          <SliderField
            label="Recent withdrawals, last 90 days"
            value={inputs.recentWithdrawals90Day}
            min={0}
            max={currencyMax}
            step={currencyStep(currencyMax)}
            onChange={(value) =>
              setInputs((previous) =>
                previous
                  ? {
                      ...previous,
                      recentWithdrawals90Day: value,
                      recentWithdrawals30Day: Math.min(previous.recentWithdrawals30Day, value),
                    }
                  : previous,
              )
            }
            formatValue={formatCurrency}
            hint="Always at or above the 30 day figure, since the 90 day window contains it."
          />
          <SliderField
            label="Cash balance held away"
            value={inputs.cashBalance}
            min={0}
            max={Math.max(100_000, Math.round(aum * 0.3))}
            step={1_000}
            onChange={(value) => update("cashBalance", value)}
            formatValue={formatCurrency}
          />
          <SliderField
            label="Days since last meeting"
            value={inputs.daysSinceLastMeeting}
            min={0}
            max={365}
            step={1}
            onChange={(value) => update("daysSinceLastMeeting", value)}
            formatValue={(value) => `${value} days`}
          />
          <SliderField
            label="Retirement date offset"
            value={inputs.retirementOffsetMonths}
            min={-24}
            max={60}
            step={1}
            onChange={(value) => update("retirementOffsetMonths", value)}
            formatValue={(value) => (value < 0 ? `${Math.abs(value)} months ago` : `${value} months away`)}
            hint="A negative value means the retirement date has already passed."
          />
          <SliderField
            label="External assets estimate"
            value={inputs.externalAssetsEstimate}
            min={0}
            max={Math.max(500_000, Math.round(aum * 1.5))}
            step={5_000}
            onChange={(value) => update("externalAssetsEstimate", value)}
            formatValue={formatCurrency}
            hint="Covers held away retirement and brokerage balances. Cash is the separate control above."
          />
          <StepperField
            label="Service issues in the last 90 days"
            value={inputs.serviceIssues90Days}
            min={0}
            max={6}
            onChange={(value) => update("serviceIssues90Days", value)}
          />
          <SliderField
            label="Portfolio drift percent"
            value={inputs.portfolioDriftPercent}
            min={0}
            max={25}
            step={0.5}
            onChange={(value) => update("portfolioDriftPercent", value)}
            formatValue={(value) => `${value} percent`}
            hint="Feeds the concentration flag, which activates only above 25 percent."
          />
          <SliderField
            label="Large deposits, last 30 days"
            value={inputs.largeDeposits30Day}
            min={0}
            max={currencyMax}
            step={currencyStep(currencyMax)}
            onChange={(value) => update("largeDeposits30Day", value)}
            formatValue={formatCurrency}
          />
          <ToggleField
            label="Rollover opportunity present"
            value={inputs.rolloverOpportunity}
            onChange={(value) => update("rolloverOpportunity", value)}
          />
        </Card>

        <div className="flex flex-col gap-4">
          {/* Stacked rather than side by side: three cards inside the middle
              column of a three panel layout leaves each one too narrow to
              read the explanation text without heavy wrapping. */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <ModelCard
              title="Asset Movement"
              polarity="attention"
              score={simulated.scored.asset_movement}
              explanation={simulated.scored.explanations.asset_movement}
            />
            <ModelCard
              title="Engagement Priority"
              polarity="attention"
              score={simulated.scored.engagement_priority}
              explanation={simulated.scored.explanations.engagement_priority}
            />
            <ModelCard
              title="Planning Opportunity"
              polarity="opportunity"
              score={simulated.scored.planning_opportunity}
              explanation={simulated.scored.explanations.planning_opportunity}
            />
          </div>
        </div>

        <Card className="flex flex-col gap-2">
          <h3 className="text-base font-semibold text-navy-900">Before and after</h3>
          <p className="text-xs text-slate-500">
            Baseline values come from the unmodified household record. Every movement below is a change in a signal, not
            a statement about what the household intends to do.
          </p>
          <div className="mt-2 flex flex-col">
            <ScoreDeltaRow
              label="Asset movement"
              baseline={baseline.scored.asset_movement.score}
              current={simulated.scored.asset_movement.score}
              polarity="attention"
            />
            <ScoreDeltaRow
              label="Engagement priority"
              baseline={baseline.scored.engagement_priority.score}
              current={simulated.scored.engagement_priority.score}
              polarity="attention"
            />
            <ScoreDeltaRow
              label="Planning opportunity"
              baseline={baseline.scored.planning_opportunity.score}
              current={simulated.scored.planning_opportunity.score}
              polarity="opportunity"
            />
            <ScoreDeltaRow
              label="Overall priority"
              baseline={baseline.scored.overall_priority_score}
              current={simulated.scored.overall_priority_score}
              polarity="attention"
            />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <SectionHeader
            title="Contributing factors in this scenario"
            description="These update as the controls move, straight from the feature values above."
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <FactorColumn title="Asset movement" factors={simulated.scored.explanations.asset_movement.top_factors} />
            <FactorColumn
              title="Engagement priority"
              factors={simulated.scored.explanations.engagement_priority.top_factors}
            />
            <FactorColumn
              title="Planning opportunity"
              factors={simulated.scored.explanations.planning_opportunity.top_factors}
            />
          </div>
        </Card>

        <ConversationPanel household={simulated.working.household} scored={simulated.scored} />
      </div>
    </div>
  );
}

function FactorColumn({ title, factors }: { title: string; factors: TopFactor[] }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</span>
      <SignalList factors={factors} />
    </div>
  );
}
