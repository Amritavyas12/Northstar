import { create } from "zustand";
import type { AdvisorAction, TopFactor } from "@/data/types/scoring";
import { readAuditTrail, recordAuditEvent, clearAuditTrail, type SessionAuditRecord } from "@/services/auditService";

/*
  A reactive view over the audit trail owned by auditService. The service
  is the single writer and owns persistence, this store exists so React
  surfaces re render when a new record lands. Initial state is read back
  from session storage, so records survive a page reload inside the same
  demo session.
*/
export interface RecordAuditArgs {
  household_id: string;
  model_id: string;
  model_version: string;
  score: number;
  top_factors: TopFactor[];
  action: AdvisorAction;
  notes?: string | null;
}

interface AuditStoreState {
  records: SessionAuditRecord[];
  recordAudit: (args: RecordAuditArgs) => void;
  clear: () => void;
}

export const useAuditStore = create<AuditStoreState>((set) => ({
  records: readAuditTrail(),
  recordAudit: (args) => {
    const record = recordAuditEvent({
      householdId: args.household_id,
      modelId: args.model_id,
      modelVersion: args.model_version,
      score: args.score,
      topFactors: args.top_factors,
      action: args.action,
      notes: args.notes ?? null,
    });
    set((state) => ({ records: [...state.records, record] }));
  },
  clear: () => {
    clearAuditTrail();
    set({ records: [] });
  },
}));
