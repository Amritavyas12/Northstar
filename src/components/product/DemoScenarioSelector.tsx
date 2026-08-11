import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Play } from "lucide-react";
import { getAll as getAllHouseholds } from "@/data/access/householdRepository";
import { DEMO_SCENARIOS } from "@/lib/demoScenarioCatalog";
import { cn } from "@/lib/utils";

/*
  A persistent affordance in the product top bar so a stakeholder demo can
  jump straight to a representative household without searching for it.
  Navigation is entirely client side against data that is already in
  memory, so the jump is effectively instant.
*/
export function DemoScenarioSelector() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const householdIdByTag = useMemo(() => {
    const map = new Map<string, string>();
    for (const household of getAllHouseholds()) {
      if (household.demo_scenario_tag) {
        map.set(household.demo_scenario_tag, household.household_id);
      }
    }
    return map;
  }, []);

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-navy-900 hover:bg-slate-50"
      >
        <Play className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
        Demo Scenarios
        <ChevronDown className={cn("h-3.5 w-3.5 text-slate-500 transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close the demo scenario menu"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-lg border border-slate-100 bg-white shadow-panel"
          >
            {DEMO_SCENARIOS.map((scenario) => {
              const householdId = householdIdByTag.get(scenario.tag);
              return (
                <button
                  key={scenario.tag}
                  type="button"
                  role="menuitem"
                  disabled={!householdId}
                  onClick={() => {
                    setOpen(false);
                    if (householdId) {
                      navigate(`/product/client-intelligence/${householdId}?highlight=${scenario.highlightModelId}`);
                    }
                  }}
                  className="flex w-full flex-col items-start gap-0.5 px-4 py-2 text-left hover:bg-slate-50 disabled:opacity-40"
                >
                  <span className="text-sm font-medium text-navy-900">{scenario.label}</span>
                  <span className="text-xs text-slate-500">{scenario.tag}</span>
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
