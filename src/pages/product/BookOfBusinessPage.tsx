import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import type { Household, HouseholdSegment, RetirementStatus } from "@/data/types/household";
import type { ScoredHousehold } from "@/data/types/scoring";
import { EmptyState } from "@/components/design/EmptyState";
import { FilterChip } from "@/components/design/FilterChip";
import { ScoreBadge } from "@/components/design/ScoreBadge";
import { SectionHeader } from "@/components/design/SectionHeader";
import { SelectField } from "@/components/design/SelectField";
import { useScoredBook, type BookRecord } from "@/hooks/useScoredBook";
import { getCohortLabel } from "@/lib/cohortLabels";
import { formatCurrency } from "@/lib/formatters";
import { fuzzyMatch } from "@/lib/fuzzySearch";

type SortColumn = "household" | "aum" | "assetMovement" | "engagement" | "opportunity" | "lastContact" | "priority";
type SortDirection = "asc" | "desc";

const COLUMNS: { column: SortColumn; label: string }[] = [
  { column: "household", label: "Household" },
  { column: "aum", label: "AUM" },
  { column: "assetMovement", label: "Asset Movement" },
  { column: "engagement", label: "Engagement" },
  { column: "opportunity", label: "Opportunity" },
  { column: "lastContact", label: "Last Contact" },
  { column: "priority", label: "Priority" },
];

const SEGMENT_OPTIONS: HouseholdSegment[] = ["Emerging", "Established", "Affluent", "HighNetWorth", "UltraHighNetWorth"];
const RETIREMENT_OPTIONS: RetirementStatus[] = ["NotRetired", "SemiRetired", "Retired"];
const COHORT_IDS = [
  "healthy_engaged",
  "quiet_loyal",
  "approaching_retirement",
  "active_rmd",
  "service_friction",
  "elevated_asset_movement",
  "held_away_rollover",
  "new_relationship",
];

function sortValue(column: SortColumn, household: Household, scored: ScoredHousehold): number | string {
  switch (column) {
    case "household":
      return household.household_display_name;
    case "aum":
      return household.aum_total;
    case "assetMovement":
      return scored.asset_movement.score;
    case "engagement":
      return scored.engagement_priority.score;
    case "opportunity":
      return scored.planning_opportunity.score;
    case "lastContact":
      return household.days_since_last_contact_any_channel;
    default:
      return scored.overall_priority_score;
  }
}

export function BookOfBusinessPage() {
  const bookRecords = useScoredBook();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [segment, setSegment] = useState("all");
  const [cohort, setCohort] = useState("all");
  const [retirementStatus, setRetirementStatus] = useState("all");
  const [rmdDueOnly, setRmdDueOnly] = useState(false);
  const [serviceIssuesOnly, setServiceIssuesOnly] = useState(false);
  const [sort, setSort] = useState<{ column: SortColumn; direction: SortDirection }>({
    column: "priority",
    direction: "desc",
  });

  const filtered = useMemo(() => {
    return bookRecords.filter((record) => {
      if (!fuzzyMatch(query, record.household.household_display_name)) return false;
      if (segment !== "all" && record.household.household_segment !== segment) return false;
      if (cohort !== "all" && record.household.cohort_id !== cohort) return false;
      if (retirementStatus !== "all" && record.household.retirement_status !== retirementStatus) return false;
      if (rmdDueOnly && !record.household.rmd_status) return false;
      if (serviceIssuesOnly && record.household.service_tickets_last_90_days_count < 3) return false;
      return true;
    });
  }, [bookRecords, query, segment, cohort, retirementStatus, rmdDueOnly, serviceIssuesOnly]);

  const sorted = useMemo(() => {
    const directionMultiplier = sort.direction === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const aValue = sortValue(sort.column, a.household, a.scored);
      const bValue = sortValue(sort.column, b.household, b.scored);
      if (typeof aValue === "string" && typeof bValue === "string") {
        return aValue.localeCompare(bValue) * directionMultiplier;
      }
      return ((aValue as number) - (bValue as number)) * directionMultiplier;
    });
  }, [filtered, sort]);

  function toggleSort(column: SortColumn) {
    setSort((previous) => {
      if (previous.column !== column) {
        return { column, direction: "desc" };
      }
      return { column, direction: previous.direction === "desc" ? "asc" : "desc" };
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="Book of Business"
        description={`${sorted.length} of ${bookRecords.length} households shown`}
      />

      <div className="flex flex-col gap-4">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by client name"
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-navy-900"
          />
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <SelectField
            label="Segment"
            value={segment}
            onChange={setSegment}
            options={[{ value: "all", label: "All segments" }, ...SEGMENT_OPTIONS.map((s) => ({ value: s, label: s }))]}
          />
          <SelectField
            label="Cohort"
            value={cohort}
            onChange={setCohort}
            options={[
              { value: "all", label: "All cohorts" },
              ...COHORT_IDS.map((id) => ({ value: id, label: getCohortLabel(id) })),
            ]}
          />
          <SelectField
            label="Retirement status"
            value={retirementStatus}
            onChange={setRetirementStatus}
            options={[{ value: "all", label: "All statuses" }, ...RETIREMENT_OPTIONS.map((s) => ({ value: s, label: s }))]}
          />
          <FilterChip label="RMD due" active={rmdDueOnly} onToggle={() => setRmdDueOnly((value) => !value)} />
          <FilterChip
            label="Service issues"
            active={serviceIssuesOnly}
            onToggle={() => setServiceIssuesOnly((value) => !value)}
          />
        </div>
      </div>

      {sorted.length === 0 ? (
        <EmptyState title="No households match" description="Try widening the search or removing a filter." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-100 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                {COLUMNS.map((headerColumn) => (
                  <th key={headerColumn.column} className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort(headerColumn.column)}
                      className="flex items-center gap-1 hover:text-navy-900"
                    >
                      {headerColumn.label}
                      {sort.column === headerColumn.column ? (
                        <span aria-hidden="true">{sort.direction === "desc" ? "↓" : "↑"}</span>
                      ) : null}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((record) => (
                <BookRow
                  key={record.household.household_id}
                  record={record}
                  onOpen={() => navigate(`/product/client-intelligence/${record.household.household_id}`)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function BookRow({ record, onOpen }: { record: BookRecord; onOpen: () => void }) {
  const { household, scored } = record;
  return (
    <tr
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") onOpen();
      }}
      className="cursor-pointer border-b border-slate-50 last:border-b-0 hover:bg-slate-50"
    >
      <td className="px-4 py-3 font-medium text-navy-900">{household.household_display_name}</td>
      <td className="px-4 py-3 text-slate-700">{formatCurrency(household.aum_total)}</td>
      <td className="px-4 py-3">
        <ScoreBadge score={scored.asset_movement.score} polarity="attention" />
      </td>
      <td className="px-4 py-3">
        <ScoreBadge score={scored.engagement_priority.score} polarity="attention" />
      </td>
      <td className="px-4 py-3">
        <ScoreBadge score={scored.planning_opportunity.score} polarity="opportunity" />
      </td>
      <td className="px-4 py-3 text-slate-700">{household.days_since_last_contact_any_channel} days ago</td>
      <td className="px-4 py-3">
        <ScoreBadge score={scored.overall_priority_score} polarity="attention" />
      </td>
    </tr>
  );
}
