import type { AdvisorAction, AuditRecord, TopFactor } from "@/data/types/scoring";
import { ADVISOR_ID } from "@/lib/constants";

/*
  The compliance trail for this prototype.

  Records persist in session storage rather than memory alone, so a
  stakeholder can walk away mid demo, come back to the same tab, and still
  inspect what happened. They deliberately do not persist beyond the tab,
  since nothing here is a real record of a real client.

  Every identifier written here is synthetic by construction. household_id
  values are the generated hh_ identifiers, never a name, and advisor_id is
  the single fictional advisor. Nothing that could be confused with a real
  client identifier is stored.
*/

const STORAGE_KEY = "northstar_audit_trail_v1";
const SESSION_KEY = "northstar_audit_session_v1";

export interface SessionAuditRecord extends AuditRecord {
  session_id: string;
}

function hasSessionStorage(): boolean {
  try {
    return typeof globalThis !== "undefined" && typeof globalThis.sessionStorage !== "undefined";
  } catch {
    return false;
  }
}

function createSessionId(): string {
  return `session_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

export function getSessionId(): string {
  if (!hasSessionStorage()) return "session_ephemeral";
  const existing = globalThis.sessionStorage.getItem(SESSION_KEY);
  if (existing) return existing;
  const created = createSessionId();
  globalThis.sessionStorage.setItem(SESSION_KEY, created);
  return created;
}

export function readAuditTrail(): SessionAuditRecord[] {
  if (!hasSessionStorage()) return [];
  try {
    const raw = globalThis.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SessionAuditRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAuditTrail(records: readonly SessionAuditRecord[]): void {
  if (!hasSessionStorage()) return;
  try {
    globalThis.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    /* A full or unavailable session store should never break the product surface. */
  }
}

export interface RecordAuditInput {
  householdId: string;
  modelId: string;
  modelVersion: string;
  score: number;
  topFactors: TopFactor[];
  action: AdvisorAction;
  notes?: string | null;
}

export function recordAuditEvent(input: RecordAuditInput): SessionAuditRecord {
  const existing = readAuditTrail();
  const record: SessionAuditRecord = {
    audit_id: `audit_${existing.length + 1}_${Date.now()}`,
    session_id: getSessionId(),
    household_id: input.householdId,
    model_id: input.modelId,
    model_version: input.modelVersion,
    score: input.score,
    top_factors: input.topFactors,
    action: input.action,
    advisor_id: ADVISOR_ID,
    notes: input.notes ?? null,
    recorded_at: new Date().toISOString(),
  };
  writeAuditTrail([...existing, record]);
  return record;
}

export function readAuditTrailForHousehold(householdId: string): SessionAuditRecord[] {
  return readAuditTrail().filter((record) => record.household_id === householdId);
}

export function clearAuditTrail(): void {
  if (!hasSessionStorage()) return;
  globalThis.sessionStorage.removeItem(STORAGE_KEY);
}
