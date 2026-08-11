import { Database, Eye, ScrollText, ShieldOff, UserCheck } from "lucide-react";
import { Hero } from "@/components/marketing/Hero";
import { ModelPillar } from "@/components/marketing/ModelPillar";
import { PrincipleCard } from "@/components/marketing/PrincipleCard";
import { PageSection } from "@/components/design/PageSection";
import { SectionHeading } from "@/components/design/SectionHeading";
import { signalModels } from "@/data/models";

const responsiblePrinciples = [
  {
    icon: UserCheck,
    title: "Human in the loop",
    description:
      "Every recommendation surfaces to an advisor for review. The system does not act on a household without a person confirming the next step.",
  },
  {
    icon: Eye,
    title: "Explainability",
    description:
      "Every score traces back to the specific feature values that contributed to it, so an advisor can see why a household surfaced.",
  },
  {
    icon: ShieldOff,
    title: "No autonomous trading",
    description:
      "The system never places a trade or initiates a transaction. It only surfaces signals for a person to evaluate.",
  },
  {
    icon: Database,
    title: "Synthetic data",
    description:
      "Every household, account, and activity record in this prototype is generated data. No real client information is used.",
  },
  {
    icon: ScrollText,
    title: "Auditability",
    description:
      "Every advisor action taken against a recommendation, such as a confirmation or a dismissal, is logged to an audit store.",
  },
];

export function LandingPage() {
  return (
    <>
      <Hero
        eyebrow="Northstar Wealth prototype"
        title="Practice Intelligence"
        valueProposition="Signal models that help an advisor see which households may warrant attention this week, and why."
        primaryCta={{ label: "Open the advisor product", to: "/product/practice-intelligence" }}
        secondaryCta={{ label: "See the architecture", to: "/architecture" }}
      />

      <PageSection tone="default">
        <SectionHeading
          eyebrow="The problem"
          title="Attention does not scale with the size of a book"
          description="An advisor typically manages 300 to 500 households at once. Reviewing every relationship by hand, every cycle, is not possible at that scale."
        />
        <p className="mt-6 max-w-3xl text-lg text-slate-700">
          Important shifts, such as a change in engagement, a life transition, or a portfolio
          drifting from its target, can sit unnoticed inside a book that size. Practice
          Intelligence does not replace an advisor judgment. It narrows a large book down to a
          short, explained list of households that may warrant a conversation this week.
        </p>
      </PageSection>

      <PageSection tone="muted">
        <SectionHeading
          eyebrow="Three signal models"
          title="Purpose built models, one for each kind of change"
          description="Each model answers a distinct business question and produces a score that an advisor can trace back to specific feature values."
        />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {signalModels.map((model, i) => (
            <ModelPillar key={model.id} model={model} index={i + 1} />
          ))}
        </div>
      </PageSection>

      <PageSection tone="default">
        <SectionHeading
          eyebrow="Responsible AI posture"
          title="Built for oversight, not autonomy"
          description="A model risk officer should be able to see, at a glance, how the system constrains itself."
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {responsiblePrinciples.map((item) => (
            <div key={item.title} className="flex flex-col gap-3 rounded-lg border border-slate-100 bg-white p-6 shadow-card">
              <item.icon className="h-6 w-6 text-blue-500" aria-hidden="true" />
              <h3 className="text-base font-semibold text-navy-900">{item.title}</h3>
              <p className="text-sm text-slate-700">{item.description}</p>
            </div>
          ))}
        </div>
      </PageSection>

      <PageSection tone="muted">
        <SectionHeading
          eyebrow="Guiding principle"
          title="Prediction is not certainty"
          description="A score describes a pattern found in the data today. It is a signal to weigh, not a directive to act on."
        />
        <div className="mt-10">
          <PrincipleCard
            title="Every surface is written as a signal, not a verdict"
            description="Copy across the product avoids certainty language and never instructs an advisor to take a specific action. Instead it names the factors contributing to a score and leaves the judgment to the advisor."
            avoidExample='"This household is leaving next quarter."'
            useExample='"Elevated attrition signal, driven primarily by a decline in meeting cadence and digital engagement. This may warrant a check in conversation."'
          />
        </div>
      </PageSection>

      <footer className="border-t border-slate-100 bg-white py-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 text-sm text-slate-500">
          <p>
            Fictional demonstration environment. Northstar Wealth is a fictional firm created for
            this prototype. All households, accounts, and activity shown are synthetic and do not
            represent any real person or account.
          </p>
          <p className="text-xs text-slate-500">Model bundle version 0.1.0, prototype release.</p>
        </div>
      </footer>
    </>
  );
}
