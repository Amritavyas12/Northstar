import { useAuditStore } from "@/store/auditStore";

export interface AuditFooterModelVersion {
  label: string;
  version: string;
}

export interface AuditFooterProps {
  householdId: string;
  modelVersions: AuditFooterModelVersion[];
}

/*
  Reads auditStore directly, since the audit trail is session state that
  lives outside the scored dataset. Shows a labeled empty state rather
  than a blank line when nothing has been recorded yet for this household.
*/
export function AuditFooter({ householdId, modelVersions }: AuditFooterProps) {
  const records = useAuditStore((state) => state.records.filter((record) => record.household_id === householdId));
  const lastRecord = [...records].sort((a, b) => b.recorded_at.localeCompare(a.recorded_at))[0];

  return (
    <footer className="flex flex-col gap-1 border-t border-slate-100 pt-4 text-xs text-slate-500">
      <div className="flex flex-wrap gap-3">
        {modelVersions.map((model) => (
          <span key={model.label}>
            {model.label} version {model.version}
          </span>
        ))}
      </div>
      {lastRecord ? (
        <p>
          Last audit event: {lastRecord.action} against {lastRecord.model_id}, score {lastRecord.score}, recorded{" "}
          {new Date(lastRecord.recorded_at).toLocaleString("en-US")}.
        </p>
      ) : (
        <p>No audit events recorded yet for this household.</p>
      )}
    </footer>
  );
}
