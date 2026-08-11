import { useMemo, useState } from "react";
import { ListChecks } from "lucide-react";
import type { Household } from "@/data/types/household";
import type { ScoredHousehold } from "@/data/types/scoring";
import { EmptyState } from "@/components/design/EmptyState";
import { FilterChip } from "@/components/design/FilterChip";
import { MetricTile } from "@/components/design/MetricTile";
import { SectionHeader } from "@/components/design/SectionHeader";
import { SegmentedControl } from "@/components/design/SegmentedControl";
import { HouseholdRow } from "@/components/product/HouseholdRow";
import { useScoredBook } from "@/hooks/useScoredBook";
import { formatCurrency } from "@/lib/formatters";

/*
  The scored dataset is built once, from the repositories, inside a
  useMemo with an empty dependency array. Sorting and filtering below only
  ever reorder or narrow this already computed array, they never call
  scoreHousehold again, per the constraint that changing a control does
  not refetch or rescore.
*/
type SortKey = "overall" | "aum" | "assetMovement" | "engagement" | "opportunity";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "overall", label: "Overall priority" },
  { value: "aum", label: "AUM" },
  { value: "assetMovement", label: "Asset movement" },
  { value: "engagement", label: "Engagement" },
  { value: "opportunity", label: "Opportunity" },
];

interface FilterDefinition {
  id: string;
  label: string;
  test: (household: Household, scored: ScoredHousehold) => boolean;
}

const FILTER_DEFINITIONS: FilterDefinition[] = [
  {
    id: "highAssetRisk",
    label: "High asset risk",
    test: (_household, scored) => scored.asset_movement.category === "High",
  },
  {
    id: "highEngagement",
    label: "High engagement",
    test: (_household, scored) => scored.engagement_priority.category === "High",
  },
  {
    id: "planningOpportunities",
    label: "Planning opportunities",
    test: (_household, scored) => scored.planning_opportunity.category === "Positive",
  },
  {
    id: "retirementWithin24Months",
    label: "Retirement within 24 months",
    test: (household) =>
      household.retirement_status !== "Retired" &&
      household.months_to_retirement_estimate !== null &&
      household.months_to_retirement_estimate <= 24,
  },
  {
    id: "largeCashMovement",
    label: "Large cash movement",
    test: (_household, scored) =>
      scored.active_triggers.some(
        (trigger) => trigger.trigger_id === "majorWithdrawalLast30Days" || trigger.trigger_id === "accountClosureLast30Days",
      ),
  },
  {
    id: "rmdDue",
    label: "RMD due",
    test: (household, scored) =>
      household.rmd_status || scored.active_triggers.some((trigger) => trigger.trigger_id === "rmdDueWithin6Months"),
  },
  {
    id: "serviceIssues",
    label: "Service issues",
    test: (household) => household.service_tickets_last_90_days_count >= 3,
  },
  {
    id: "rolloverOpportunity",
    label: "Rollover opportunity",
    test: (household) =>
      household.aum_total > 0 &&
      (household.held_away_401k_estimate + household.held_away_ira_estimate) / household.aum_total >= 0.4,
  },
];

const DISPLAY_LIMIT = 12;

function sortValue(sortKey: SortKey, household: Household, scored: ScoredHousehold): number {
  switch (sortKey) {
    case "aum":
      return household.aum_total;
    case "assetMovement":
      return scored.asset_movement.score;
    case "engagement":
      return scored.engagement_priority.score;
    case "opportunity":
      return scored.planning_opportunity.score;
    default:
      return scored.overall_priority_score;
  }
}

const TODAY_LABEL = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
}).format(new Date());

export function PracticeIntelligencePage() {
  const [sortKey, setSortKey] = useState<SortKey>("overall");
  const [activeFilterIds, setActiveFilterIds] = useState<Set<string>>(new Set());

  const bookRecords = useScoredBook();

  const metrics = useMemo(() => {
    return {
      totalHouseholds: bookRecords.length,
      totalAum: bookRecords.reduce((sum, record) => sum + record.household.aum_total, 0),
      requiringAttention: bookRecords.filter((record) => record.scored.overall_priority_category !== "Low").length,
      highAssetMovement: bookRecords.filter((record) => record.scored.asset_movement.category === "High").length,
      highEngagement: bookRecords.filter((record) => record.scored.engagement_priority.category === "High").length,
      strongPlanning: bookRecords.filter((record) => record.scored.planning_opportunity.category === "Positive").length,
    };
  }, [bookRecords]);

  function toggleFilter(id: string) {
    setActiveFilterIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  const { visible, totalMatching } = useMemo(() => {
    const activeDefinitions = FILTER_DEFINITIONS.filter((definition) => activeFilterIds.has(definition.id));
    const filtered = bookRecords.filter((record) =>
      activeDefinitions.every((definition) => definition.test(record.household, record.scored)),
    );
    const sorted = [...filtered].sort(
      (a, b) => sortValue(sortKey, b.household, b.scored) - sortValue(sortKey, a.household, a.scored),
    );
    return { visible: sorted.slice(0, DISPLAY_LIMIT), totalMatching: filtered.length };
  }, [bookRecords, sortKey, activeFilterIds]);

  const activeSortLabel = SORT_OPTIONS.find((option) => option.value === sortKey)?.label ?? "overall priority";

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-medium text-slate-500">Good morning, Alex</p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-semibold text-navy-900">Practice Intelligence</h1>
          <span className="text-sm text-slate-500">{TODAY_LABEL}</span>
        </div>
        <p className="text-sm text-slate-500">Prioritized insights across your book of business</p>
      </header>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <MetricTile label="Total Households" value={metrics.totalHouseholds.toLocaleString("en-US")} />
        <MetricTile label="Assets Under Management" value={formatCurrency(metrics.totalAum)} />
        <MetricTile
          label="Relationships Requiring Attention Today"
          value={metrics.requiringAttention.toLocaleString("en-US")}
        />
        <MetricTile label="High Asset Movement Risk" value={metrics.highAssetMovement.toLocaleString("en-US")} />
        <MetricTile label="High Engagement Priority" value={metrics.highEngagement.toLocaleString("en-US")} />
        <MetricTile label="Strong Planning Opportunities" value={metrics.strongPlanning.toLocaleString("en-US")} />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeader
          title="Today's Priorities"
          description={`Showing ${visible.length} of ${totalMatching} matching households, sorted by ${activeSortLabel.toLowerCase()}`}
          actions={
            <SegmentedControl
              ariaLabel="Sort priorities"
              value={sortKey}
              onChange={(value) => setSortKey(value as SortKey)}
              options={SORT_OPTIONS}
            />
          }
        />

        <div className="flex flex-wrap gap-2">
          {FILTER_DEFINITIONS.map((filter) => (
            <FilterChip
              key={filter.id}
              label={filter.label}
              active={activeFilterIds.has(filter.id)}
              onToggle={() => toggleFilter(filter.id)}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2">
          {visible.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No households match"
              description="Try removing a filter chip to widen the results."
            />
          ) : (
            visible.map((record) => (
              <HouseholdRow key={record.household.household_id} household={record.household} scored={record.scored} />
            ))
          )}
        </div>
      </section>
    </div>
  );
}
