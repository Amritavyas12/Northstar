import type { SignalModel } from "@/data/models";
import { Badge } from "@/components/ui/Badge";

const bandTone: Record<string, "low" | "moderate" | "elevated"> = {
  Low: "low",
  Moderate: "moderate",
  Elevated: "elevated",
};

export interface ModelPillarProps {
  model: SignalModel;
  index: number;
}

export function ModelPillar({ model, index }: ModelPillarProps) {
  return (
    <div className="flex h-full flex-col gap-5 rounded-lg border border-slate-100 bg-white p-8 shadow-card">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-semibold text-white">
          {index}
        </span>
        <h3 className="text-xl font-semibold text-navy-900">{model.name}</h3>
      </div>

      <p className="text-slate-700">{model.purpose}</p>

      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Business question
        </span>
        <p className="text-sm text-slate-700">{model.businessQuestion}</p>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Sample signal
        </span>
        <p className="text-sm text-slate-700">{model.sampleSignal}</p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Score range
        </span>
        <p className="text-sm text-slate-700">{model.scoreRangeLabel}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {model.bands.map((band) => (
            <Badge key={band.label} tone={bandTone[band.label]}>
              {band.label}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
