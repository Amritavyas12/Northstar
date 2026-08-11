import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";

export interface HeroCta {
  label: string;
  to: string;
}

export interface HeroProps {
  eyebrow: string;
  title: string;
  valueProposition: string;
  primaryCta: HeroCta;
  secondaryCta: HeroCta;
}

export function Hero({ eyebrow, title, valueProposition, primaryCta, secondaryCta }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-navy-900 text-white">
      <HeroComposition />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-28">
        <span className="text-sm font-semibold uppercase tracking-wide text-blue-200">
          {eyebrow}
        </span>
        <h1 className="max-w-3xl text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="max-w-2xl text-lg text-slate-100/90">{valueProposition}</p>
        <div className="flex flex-wrap gap-4 pt-2">
          <Button asChild size="lg">
            <Link to={primaryCta.to}>{primaryCta.label}</Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="bg-transparent text-white border-white/40 hover:bg-white/10">
            <Link to={secondaryCta.to}>{secondaryCta.label}</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

function HeroComposition() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
    >
      <defs>
        <radialGradient id="heroGlow" cx="70%" cy="20%" r="70%">
          <stop offset="0%" stopColor="var(--color-blue-500)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--color-navy-900)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="600" fill="url(#heroGlow)" />
      <g stroke="var(--color-blue-400)" strokeOpacity="0.35" strokeWidth="1">
        <line x1="120" y1="480" x2="420" y2="320" />
        <line x1="420" y1="320" x2="760" y2="380" />
        <line x1="760" y1="380" x2="1040" y2="200" />
        <line x1="420" y1="320" x2="620" y2="140" />
      </g>
      <g fill="var(--color-blue-400)" fillOpacity="0.85">
        <circle cx="120" cy="480" r="6" />
        <circle cx="420" cy="320" r="9" />
        <circle cx="760" cy="380" r="7" />
        <circle cx="1040" cy="200" r="10" />
        <circle cx="620" cy="140" r="6" />
      </g>
      <g fill="none" stroke="var(--color-teal-500)" strokeOpacity="0.4" strokeWidth="1.5">
        <circle cx="980" cy="440" r="90" />
        <circle cx="980" cy="440" r="140" />
      </g>
    </svg>
  );
}
