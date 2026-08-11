import { Ban, Eye, Gauge, Lock, Scale, ScrollText, Activity, UserCheck } from "lucide-react";
import { AIControlCard, type ControlStatus } from "@/components/product/AIControlCard";
import { SectionHeader } from "@/components/design/SectionHeader";
import { Badge } from "@/components/ui/Badge";

const CONTROLS: {
  title: string;
  description: string;
  status: ControlStatus;
  icon: typeof UserCheck;
  enforcement: string[];
}[] = [
  {
    title: "Human in the Loop",
    description:
      "Every recommendation surfaces to an advisor for review. The system does not act on a household without a person confirming the next step.",
    status: "Enforced",
    icon: UserCheck,
    enforcement: [
      "No score triggers an outbound action anywhere in the codebase.",
      "Each household row exposes explicit advisor actions, and the row only records what the advisor chose.",
      "The suggested conversation panel proposes talking points, never a transaction.",
    ],
  },
  {
    title: "Explainability",
    description:
      "Every score traces back to the specific feature values that produced it, down to the raw number, the normalized value, and the weight applied.",
    status: "Enforced",
    icon: Eye,
    enforcement: [
      "The explanation service derives factors from the same feature computation the model itself ran, not a second copy of the logic.",
      "Every model card carries a Why am I seeing this expander showing raw value, normalized value, weight, and point contribution.",
      "Model Explorer publishes the full feature list, weights, and formula for all three models.",
    ],
  },
  {
    title: "Data Privacy",
    description:
      "No real personal information exists anywhere in this prototype. Every household, name, and transaction is generated.",
    status: "Enforced",
    icon: Lock,
    enforcement: [
      "All records come from a deterministic seed script and live under a generated directory that is never hand edited.",
      "Names are paired from two disjoint synthetic pools so no combination matches a real person by construction.",
      "Geography is stored only as a coarse region, never a city or address.",
    ],
  },
  {
    title: "Fairness",
    description:
      "Attributes that could act as proxies for protected characteristics are identified on every household record rather than left implicit.",
    status: "In Review",
    icon: Scale,
    enforcement: [
      "Every household carries a sensitivity flags array naming the proxy concerns that apply to it.",
      "Model cards include a sensitive feature review section per model.",
      "Formal disparate impact testing has not been performed, which is why this control is marked in review rather than enforced.",
    ],
  },
  {
    title: "Model Monitoring",
    description:
      "Score distributions, drift status, and evaluation metrics are published per model rather than assumed stable.",
    status: "In Review",
    icon: Activity,
    enforcement: [
      "The monitoring page publishes per model metrics and a prediction distribution for each.",
      "Every metric on that page is labeled as simulated, since this prototype has no production traffic to measure.",
      "A production deployment would replace the generated metrics file with a real evaluation pipeline.",
    ],
  },
  {
    title: "Confidence",
    description:
      "Every score carries a confidence label derived from how much feature data was available and how close the score sits to a category boundary.",
    status: "Enforced",
    icon: Gauge,
    enforcement: [
      "Confidence is only ever Low, Moderate, or High. It is never rendered as a percentage, because a percentage would imply a precision this prototype cannot defend.",
      "A score sitting near a category threshold is reported at lower confidence, since a small change in one feature would move its label.",
    ],
  },
  {
    title: "Auditability",
    description:
      "Every advisor interaction with a recommendation is recorded with enough context to reconstruct what the advisor was looking at.",
    status: "Enforced",
    icon: ScrollText,
    enforcement: [
      "Each audit record captures the session, household, model, model version, score, top factors, action, and timestamp.",
      "Records persist in session storage so a demo can be inspected mid session.",
      "The feedback analytics page reads the same trail and can export it as JSON.",
    ],
  },
  {
    title: "No Autonomous Trading",
    description:
      "The system never places a trade, moves money, or initiates a transaction of any kind, under any score.",
    status: "Enforced",
    icon: Ban,
    enforcement: [
      "There is no trading interface, brokerage integration, or money movement code path in this repository.",
      "The data layer is read only. The repositories expose no write API at all.",
      "The what if simulator edits a working copy in memory and never writes back to a household record.",
    ],
  },
];

export function AIControlsPage() {
  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="AI Controls"
        description="The governance posture of this prototype, control by control, with how each one is actually enforced in the code."
        actions={<Badge tone="info">Prototype Model v0.1</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {CONTROLS.map((control) => (
          <AIControlCard
            key={control.title}
            title={control.title}
            description={control.description}
            status={control.status}
            icon={control.icon}
            enforcement={control.enforcement}
          />
        ))}
      </div>

      <p className="text-xs text-slate-500">
        Fictional demonstration environment. Northstar Wealth is a fictional firm and every record in this prototype is
        synthetic. Model bundle version 0.1, prototype release.
      </p>
    </div>
  );
}
