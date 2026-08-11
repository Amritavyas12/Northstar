import { create } from "zustand";
import type { ScenarioInputs } from "@/lib/scenario";

/*
  Saved what if scenarios for the current session only. Nothing here is
  persisted beyond the tab, and nothing here writes back to the household
  repository, a saved scenario is a set of control positions, not a change
  to any client record.
*/
export interface SavedScenario {
  scenario_id: string;
  name: string;
  household_id: string;
  inputs: ScenarioInputs;
  saved_at: string;
}

interface SimulationStoreState {
  scenarios: SavedScenario[];
  saveScenario: (entry: Omit<SavedScenario, "scenario_id" | "saved_at">) => void;
  clear: () => void;
}

export const useSimulationStore = create<SimulationStoreState>((set) => ({
  scenarios: [],
  saveScenario: (entry) =>
    set((state) => ({
      scenarios: [
        ...state.scenarios,
        {
          ...entry,
          scenario_id: `scenario_${state.scenarios.length + 1}_${Date.now()}`,
          saved_at: new Date().toISOString(),
        },
      ],
    })),
  clear: () => set({ scenarios: [] }),
}));
