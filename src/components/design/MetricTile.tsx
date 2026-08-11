import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface MetricTileProps extends HTMLAttributes<HTMLDivElement> {
  label: string;
  value: string;
  description?: string;
}

export function MetricTile({ label, value, description, className, ...props }: MetricTileProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-md border border-slate-100 bg-slate-50 p-4",
        className,
      )}
      {...props}
    >
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <span className="text-2xl font-semibold text-navy-900">{value}</span>
      {description ? <span className="text-xs text-slate-500">{description}</span> : null}
    </div>
  );
}
