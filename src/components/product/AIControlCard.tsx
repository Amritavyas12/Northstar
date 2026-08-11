import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/design/Card";
import { Badge } from "@/components/ui/Badge";

/*
  The marketing PrincipleCard takes an avoid example and a use example,
  which is the wrong shape for a governance control. This is the product
  side equivalent: a control, its current enforcement status, and an
  expander describing how the prototype actually enforces it.
*/
export type ControlStatus = "Enforced" | "In Review" | "Not Applicable";

export interface AIControlCardProps {
  title: string;
  description: string;
  status: ControlStatus;
  icon: LucideIcon;
  enforcement: string[];
}

const STATUS_TONE: Record<ControlStatus, "positive" | "moderate" | "neutral"> = {
  Enforced: "positive",
  "In Review": "moderate",
  "Not Applicable": "neutral",
};

export function AIControlCard({ title, description, status, icon: Icon, enforcement }: AIControlCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Card className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-blue-500" aria-hidden="true" />
          <h3 className="text-base font-semibold text-navy-900">{title}</h3>
        </div>
        <Badge tone={STATUS_TONE[status]}>{status}</Badge>
      </div>

      <p className="text-sm text-slate-700">{description}</p>

      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className="mt-auto self-start text-xs font-medium text-blue-500 hover:text-blue-600"
      >
        {expanded ? "Hide enforcement detail" : "How this is enforced in the prototype"}
      </button>

      {expanded ? (
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {enforcement.map((item) => (
            <li key={item} className="text-xs text-slate-700">
              {item}
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
