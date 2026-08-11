import { cn } from "@/lib/utils";

export interface SegmentedControlOption {
  value: string;
  label: string;
}

export interface SegmentedControlProps {
  options: SegmentedControlOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  ariaLabel: string;
}

export function SegmentedControl({ options, value, onChange, className, ariaLabel }: SegmentedControlProps) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center rounded-md border border-slate-300 bg-white p-1",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-sm px-3 py-1 text-sm font-medium transition-colors",
              selected ? "bg-navy-900 text-white" : "text-slate-700 hover:bg-slate-100",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
