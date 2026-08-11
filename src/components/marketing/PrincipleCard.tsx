export interface PrincipleCardProps {
  title: string;
  description: string;
  avoidExample: string;
  useExample: string;
}

export function PrincipleCard({ title, description, avoidExample, useExample }: PrincipleCardProps) {
  return (
    <div className="grid gap-8 rounded-lg border border-slate-100 bg-white p-8 shadow-card md:grid-cols-2">
      <div className="flex flex-col gap-4">
        <h3 className="text-2xl font-semibold text-navy-900">{title}</h3>
        <p className="text-slate-700">{description}</p>
      </div>
      <div className="flex flex-col gap-4">
        <div className="rounded-md border border-rust-100 bg-rust-100/40 p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-rust-600">
            Language the product avoids
          </span>
          <p className="mt-2 font-mono text-sm text-slate-700">{avoidExample}</p>
        </div>
        <div className="rounded-md border border-teal-100 bg-teal-100/50 p-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-teal-600">
            Language the product uses
          </span>
          <p className="mt-2 font-mono text-sm text-slate-700">{useExample}</p>
        </div>
      </div>
    </div>
  );
}
