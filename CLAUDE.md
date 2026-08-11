# Northstar Practice Intelligence

A fictional wealth management prototype. The advisor persona is Alex Morgan, a
financial advisor at Northstar Wealth. All data in this repository is
synthetic. Northstar Wealth does not exist.

## Non negotiable rules

1. No hyphens, en dashes, or em dashes anywhere. Rephrase using words, colons,
   parentheses, or slashes instead. This applies to code identifiers, UI copy,
   comments, and generated data.
2. Signal language only. Never claim certainty, never issue trading
   directives, never say a client "will" do something. Use phrases such as
   "may warrant review," "elevated signal," or "factors contributing to the
   score."
3. Every score in the UI must derive from feature values in the synthetic
   dataset via the scoring services. No hardcoded final scores in components.
4. Every insight surface must answer who, why, and what conversation.
5. Human in the loop everywhere. The advisor confirms actions. The system
   never executes trades.
6. Log every advisor action taken against a recommendation into the audit
   store: model version, score, top factors, action taken, timestamp.
7. Never persist real personal information. Names, cities, employers, and any
   other identifiers must be synthetic and clearly fictional.
8. Every model panel must expose a way to see contributing factors and
   confidence, not just a final number.

## Stack

React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix primitives),
Recharts, Zustand, React Router v6, lucide react for icons, seedrandom for
deterministic synthetic data, Vitest plus React Testing Library for tests.

## File conventions

Components in PascalCase, one component per file. Services and models in
camelCase. Types in PascalCase. No default exports for services. Colocate
component styles via Tailwind classes, not CSS modules.

## Repository layout

- src/app: router and layout shells (MarketingLayout, ProductLayout)
- src/components/design: shared primitives (Card, MetricTile, ScoreBadge,
  SegmentedControl, SectionHeader, EmptyState, and friends)
- src/components/ui: low level shadcn style primitives (Button, Badge)
- src/components/marketing: components used only on the stakeholder facing
  pages
- src/data/types: hand authored TypeScript types for the domain model
- src/data/generated: output of the seed script only, see below
- src/data/access: repositories that read the generated data
- src/models: scoring model implementations
- src/services: scoring, explanation, prioritization, feedback, and audit
  services
- src/pages/marketing and src/pages/product: route level page components
- scripts/generateSyntheticData.ts: the one deterministic seed script

## Do not touch without instruction

Files under src/data/generated are regenerated only by running
scripts/generateSyntheticData.ts through pnpm run seed. Do not hand edit
generated files.

## Design tokens

Colors live in src/styles/tokens.css. Do not introduce new colors ad hoc.
Reference tokens through var(--color-navy-900), var(--color-blue-500), or the
Tailwind color scale that points back to those variables. Status colors
(high, moderate, low, positive) must always be paired with a visible text
label, since meaning cannot depend on color alone.

## Verification before ending a session

Run pnpm typecheck, pnpm lint, pnpm test, and pnpm build. Report any failures
with root cause and fix them before finishing.
