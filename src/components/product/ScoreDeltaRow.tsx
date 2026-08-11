import { cn } from "@/lib/utils";

export interface ScoreDeltaRowProps {
  label: string;
  baseline: number;
  current: number;
  /*
    Whether a rising number is a signal to look into (attention) or a
    growing opportunity. This only changes the color, never the wording,
    since the wording always states the movement rather than interpreting
    it as a client intention.
  */
  polarity: "attention" | "opportunity";
}

export function ScoreDeltaRow({ label, baseline, current, polarity }: ScoreDeltaRowProps) {
  const delta = current - baseline;
  const glyph = delta > 0 ? "▲" : delta < 0 ? "▼" : "■";

  const toneClass =
    delta === 0
      ? "text-slate-500"
      : polarity === "opportunity"
        ? delta > 0
          ? "text-status-positive-text"
          : "text-slate-700"
        : delta > 0
          ? "text-status-high-text"
          : "text-status-positive-text";

  const movement =
    delta === 0
      ? `holds at ${current}`
      : delta > 0
        ? `increased from ${baseline} to ${current}`
        : `decreased from ${baseline} to ${current}`;

  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-2 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-navy-900">{label}</span>
        <span className={cn("flex items-center gap-1 text-sm font-semibold", toneClass)}>
          <span aria-hidden="true">{glyph}</span>
          {delta > 0 ? `plus ${delta}` : delta < 0 ? `minus ${Math.abs(delta)}` : "no change"}
        </span>
      </div>
      <p className="text-xs text-slate-500">
        {label} signal {movement}.
      </p>
    </div>
  );
}
