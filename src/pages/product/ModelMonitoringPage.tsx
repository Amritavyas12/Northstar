import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle } from "lucide-react";
import monitoringMetrics from "@/data/generated/monitoringMetrics.json";
import { Card } from "@/components/design/Card";
import { MetricTile } from "@/components/design/MetricTile";
import { SectionHeader } from "@/components/design/SectionHeader";
import { Badge } from "@/components/ui/Badge";
import { useFeedbackStore } from "@/store/feedbackStore";
import { formatDateLabel } from "@/lib/formatters";

interface MonitoringModel {
  model_id: string;
  model_label: string;
  model_version: string;
  last_evaluated: string;
  simulated: boolean;
  precision: number;
  recall: number;
  auc: number;
  calibration_score: number;
  drift_status: string;
  distribution: { band: string; count: number }[];
}

const metrics = monitoringMetrics as { disclaimer: string; generated_at: string; models: MonitoringModel[] };

const DRIFT_TONE: Record<string, "positive" | "moderate" | "elevated" | "neutral"> = {
  Stable: "positive",
  Watch: "moderate",
  Elevated: "elevated",
};

const MODEL_LABELS: Record<string, string> = {
  assetMovementModel: "Asset Movement",
  engagementPriorityModel: "Engagement Priority",
  planningOpportunityModel: "Planning Opportunity",
};

export function ModelMonitoringPage() {
  const feedbackEntries = useFeedbackStore((state) => state.entries);

  const businessMetrics = useMemo(() => {
    const reviewed = feedbackEntries.length;
    const actioned = feedbackEntries.filter(
      (entry) => entry.action === "ConfirmedForOutreach" || entry.action === "CompletedConversation",
    ).length;
    const dismissed = feedbackEntries.filter((entry) => entry.action === "Dismissed").length;
    const useful = feedbackEntries.filter((entry) => entry.action === "MarkedUseful").length;

    const perModel = new Map<string, number>();
    for (const entry of feedbackEntries) {
      perModel.set(entry.model_id, (perModel.get(entry.model_id) ?? 0) + 1);
    }
    const mostActed = [...perModel.entries()].sort((a, b) => b[1] - a[1])[0];

    const percent = (value: number) => (reviewed === 0 ? "Not yet measured" : `${Math.round((value / reviewed) * 100)} percent`);

    return {
      reviewed,
      adoption: reviewed === 0 ? "No activity yet" : "1 of 1 advisors active",
      conversion: percent(actioned),
      dismissal: percent(dismissed),
      useful: percent(useful),
      mostActed: mostActed ? mostActed[0] : "Not yet measured",
    };
  }, [feedbackEntries]);

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="Model Monitoring"
        description="Evaluation metrics, score distributions, and drift status for each model."
      />

      <div className="flex items-start gap-3 rounded-lg border border-amber-500 bg-status-moderate-surface p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-status-moderate-text" aria-hidden="true" />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-status-moderate-text">Simulated prototype monitoring metrics</p>
          <p className="text-sm text-slate-700">{metrics.disclaimer}</p>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {metrics.models.map((model) => (
          <Card key={model.model_id} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col">
                <h3 className="text-base font-semibold text-navy-900">{model.model_label}</h3>
                <span className="text-xs text-slate-500">
                  Version {model.model_version}, last evaluated {formatDateLabel(model.last_evaluated)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="moderate">Simulated</Badge>
                <Badge tone={DRIFT_TONE[model.drift_status] ?? "neutral"}>Drift: {model.drift_status}</Badge>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <MetricTile label="Precision (simulated)" value={model.precision.toFixed(3)} />
              <MetricTile label="Recall (simulated)" value={model.recall.toFixed(3)} />
              <MetricTile label="AUC (simulated)" value={model.auc.toFixed(3)} />
              <MetricTile label="Calibration (simulated)" value={model.calibration_score.toFixed(3)} />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Prediction distribution across the book
              </span>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={model.distribution} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-slate-100)" vertical={false} />
                    <XAxis
                      dataKey="band"
                      tick={{ fontSize: 11, fill: "var(--color-slate-500)" }}
                      axisLine={{ stroke: "var(--color-slate-300)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "var(--color-slate-500)" }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--color-slate-50)" }}
                      contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: "var(--color-slate-300)" }}
                      formatter={(value: number) => [`${value} households`, "Count"]}
                    />
                    <Bar dataKey="count" fill="var(--color-blue-500)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-slate-500">
                Distribution buckets are the real spread of scores this dataset produces. The four metrics above are
                simulated.
              </p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col gap-4">
        <SectionHeader
          title="Business and product metrics"
          description="Measured from advisor feedback captured during this session, so these begin empty and fill as the product is used."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricTile label="Advisor adoption estimate" value={businessMetrics.adoption} />
          <MetricTile label="Insights reviewed" value={businessMetrics.reviewed.toLocaleString("en-US")} />
          <MetricTile label="Insight to action conversion" value={businessMetrics.conversion} />
          <MetricTile label="Dismissal rate" value={businessMetrics.dismissal} />
          <MetricTile label="Marked useful" value={businessMetrics.useful} />
          <MetricTile
            label="Most frequently acted on model"
            value={MODEL_LABELS[businessMetrics.mostActed] ?? businessMetrics.mostActed}
          />
        </div>
      </Card>
    </div>
  );
}
