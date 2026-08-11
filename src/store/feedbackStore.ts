import { create } from "zustand";
import type { AdvisorAction } from "@/data/types/scoring";

/*
  A lightweight, analytics oriented record of advisor feedback on a
  recommendation: which household, which model, and what action. This is
  what FeedbackAnalyticsPage summarizes. The full compliance record with
  score and top factors lives in auditStore, not here.
*/
export interface FeedbackEntry {
  feedback_id: string;
  household_id: string;
  household_display_name: string;
  model_id: string;
  action: AdvisorAction;
  recorded_at: string;
}

interface FeedbackStoreState {
  entries: FeedbackEntry[];
  recordFeedback: (entry: Omit<FeedbackEntry, "feedback_id" | "recorded_at">) => void;
  clear: () => void;
}

export const useFeedbackStore = create<FeedbackStoreState>((set) => ({
  entries: [],
  recordFeedback: (entry) =>
    set((state) => ({
      entries: [
        ...state.entries,
        {
          ...entry,
          feedback_id: `feedback_${state.entries.length + 1}_${Date.now()}`,
          recorded_at: new Date().toISOString(),
        },
      ],
    })),
  clear: () => set({ entries: [] }),
}));
