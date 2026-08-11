import { useMemo } from "react";
import { Download, MessageSquare } from "lucide-react";
import { Card } from "@/components/design/Card";
import { EmptyState } from "@/components/design/EmptyState";
import { MetricTile } from "@/components/design/MetricTile";
import { SectionHeader } from "@/components/design/SectionHeader";
import { Button } from "@/components/ui/Button";
import { useFeedbackStore } from "@/store/feedbackStore";
import { useAuditStore } from "@/store/auditStore";
import { getSessionId } from "@/services/auditService";
import { useScoredBook } from "@/hooks/useScoredBook";

const ACTION_LABELS: Record<string, string> = {
  MarkedUseful: "Useful",
  MarkedNotUseful: "Not Useful",
  ConfirmedForOutreach: "Contact Client",
  Dismissed: "Dismiss",
  Snoozed: "Snooze 7 Days",
  CompletedConversation: "Already Addressed",
  Viewed: "Viewed",
};

const MODEL_LABELS: Record<string, string> = {
  assetMovementModel: "Asset Movement",
  engagementPriorityModel: "Engagement Priority",
  planningOpportunityModel: "Planning Opportunity",
};

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString("en-US");
}

export function FeedbackAnalyticsPage() {
  const feedbackEntries = useFeedbackStore((state) => state.entries);
  const auditRecords = useAuditStore((state) => state.records);
  const bookRecords = useScoredBook();

  const summary = useMemo(() => {
    const reviewed = feedbackEntries.length;
    const useful = feedbackEntries.filter((entry) => entry.action === "MarkedUseful").length;
    const actioned = feedbackEntries.filter(
      (entry) => entry.action === "ConfirmedForOutreach" || entry.action === "CompletedConversation",
    ).length;
    const dismissed = feedbackEntries.filter((entry) => entry.action === "Dismissed").length;

    const perModel = new Map<string, number>();
    for (const entry of feedbackEntries) {
      perModel.set(entry.model_id, (perModel.get(entry.model_id) ?? 0) + 1);
    }
    const mostActed = [...perModel.entries()].sort((a, b) => b[1] - a[1])[0];

    const percent = (value: number) => (reviewed === 0 ? "Not yet measured" : `${Math.round((value / reviewed) * 100)} percent`);

    return {
      surfaced: bookRecords.filter((record) => record.scored.overall_priority_category !== "Low").length,
      reviewed,
      usefulPercent: percent(useful),
      actionPercent: percent(actioned),
      dismissalPercent: percent(dismissed),
      mostActedModel: mostActed ? (MODEL_LABELS[mostActed[0]] ?? mostActed[0]) : "Not yet measured",
    };
  }, [feedbackEntries, bookRecords]);

  /*
    The audit trail carries the score and the top factors, the feedback log
    carries the action. Joining them by household and model gives a row an
    advisor and a reviewer can both read.
  */
  const logRows = useMemo(() => {
    return [...auditRecords]
      .sort((a, b) => b.recorded_at.localeCompare(a.recorded_at))
      .map((record) => {
        const household = bookRecords.find((entry) => entry.household.household_id === record.household_id);
        return {
          key: record.audit_id,
          timestamp: record.recorded_at,
          householdName: household?.household.household_display_name ?? record.household_id,
          modelLabel: MODEL_LABELS[record.model_id] ?? record.model_id,
          score: record.score,
          factorSummary:
            record.top_factors.length === 0
              ? "No contributing factors recorded"
              : record.top_factors.map((factor) => factor.feature_label).join(", "),
          action: ACTION_LABELS[record.action] ?? record.action,
        };
      });
  }, [auditRecords, bookRecords]);

  function exportSessionLog() {
    const payload = {
      session_id: getSessionId(),
      exported_at: new Date().toISOString(),
      disclaimer:
        "Fictional demonstration environment. Every household in this log is synthetic and does not represent any real person or account.",
      summary,
      feedback_entries: feedbackEntries,
      audit_records: auditRecords,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `northstar_session_log_${getSessionId()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="Feedback Analytics"
        description="What the advisor did with the recommendations surfaced during this session."
        actions={
          <Button variant="secondary" size="sm" onClick={exportSessionLog} disabled={auditRecords.length === 0}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export session log as JSON
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricTile label="Insights surfaced" value={summary.surfaced.toLocaleString("en-US")} />
        <MetricTile label="Insights reviewed" value={summary.reviewed.toLocaleString("en-US")} />
        <MetricTile label="Useful insight percent" value={summary.usefulPercent} />
        <MetricTile label="Advisor action percent" value={summary.actionPercent} />
        <MetricTile label="Dismissal percent" value={summary.dismissalPercent} />
        <MetricTile label="Most frequently acted on model" value={summary.mostActedModel} />
      </div>

      <Card className="flex flex-col gap-4">
        <SectionHeader
          title="Feedback log"
          description="Every advisor action recorded this session, most recent first."
        />
        {logRows.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No feedback captured yet"
            description="Open a household on Practice Intelligence, expand the row, and choose an action. It appears here immediately."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">Household</th>
                  <th className="px-3 py-2">Model</th>
                  <th className="px-3 py-2">Score</th>
                  <th className="px-3 py-2">Factor summary</th>
                  <th className="px-3 py-2">Advisor action</th>
                </tr>
              </thead>
              <tbody>
                {logRows.map((row) => (
                  <tr key={row.key} className="border-b border-slate-50 align-top last:border-b-0">
                    <td className="px-3 py-2 text-slate-500">{formatTimestamp(row.timestamp)}</td>
                    <td className="px-3 py-2 font-medium text-navy-900">{row.householdName}</td>
                    <td className="px-3 py-2 text-slate-700">{row.modelLabel}</td>
                    <td className="px-3 py-2 text-slate-700">{row.score}</td>
                    <td className="px-3 py-2 text-slate-700">{row.factorSummary}</td>
                    <td className="px-3 py-2 text-slate-700">{row.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
