const modelBoxes = [
  { label: "Attrition Signal Model" },
  { label: "Opportunity Signal Model" },
  { label: "Alignment Signal Model" },
];

const serviceBoxes = [
  { label: "Scoring Service" },
  { label: "Explanation Service" },
  { label: "Prioritization Service" },
  { label: "Feedback Service" },
  { label: "Audit Service" },
];

const modelBoxWidth = 280;
const modelBoxXs = [50, 360, 670];

const serviceBoxWidth = 175;
const serviceBoxXs = [30, 221, 412, 603, 794];

export function ArchitectureDiagram() {
  return (
    <svg
      role="img"
      aria-label="Architecture diagram showing the data layer feeding three signal models, which feed five services, which feed the advisor UI layer"
      viewBox="0 0 1000 610"
      className="h-auto w-full"
    >
      <defs>
        <marker
          id="archArrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0,0 L10,5 L0,10 z" fill="var(--color-slate-500)" />
        </marker>
      </defs>

      <LayerLabel x={50} y={14} text="Data layer" />
      <rect x={50} y={20} width={900} height={80} rx={10} fill="var(--color-slate-50)" stroke="var(--color-slate-300)" />
      <text x={500} y={55} textAnchor="middle" className="fill-navy-900 text-[15px] font-semibold">
        Synthetic household, account, and activity records
      </text>
      <text x={500} y={78} textAnchor="middle" className="fill-slate-500 text-[12px]">
        Generated deterministically by the seed script, no real client data
      </text>

      <line x1={500} y1={100} x2={500} y2={148} stroke="var(--color-slate-500)" markerEnd="url(#archArrow)" />

      <LayerLabel x={50} y={144} text="Model layer" />
      {modelBoxes.map((box, i) => (
        <g key={box.label}>
          <rect
            x={modelBoxXs[i]}
            y={150}
            width={modelBoxWidth}
            height={100}
            rx={10}
            fill="var(--color-blue-100)"
            stroke="var(--color-blue-400)"
          />
          <text
            x={modelBoxXs[i] + modelBoxWidth / 2}
            y={205}
            textAnchor="middle"
            className="fill-navy-900 text-[14px] font-semibold"
          >
            {box.label}
          </text>
        </g>
      ))}

      <line x1={500} y1={250} x2={500} y2={298} stroke="var(--color-slate-500)" markerEnd="url(#archArrow)" />

      <LayerLabel x={30} y={294} text="Services layer" />
      {serviceBoxes.map((box, i) => (
        <g key={box.label}>
          <rect
            x={serviceBoxXs[i]}
            y={300}
            width={serviceBoxWidth}
            height={110}
            rx={10}
            fill="var(--color-teal-100)"
            stroke="var(--color-teal-500)"
          />
          <text
            x={serviceBoxXs[i] + serviceBoxWidth / 2}
            y={358}
            textAnchor="middle"
            className="fill-navy-900 text-[13px] font-semibold"
          >
            {box.label}
          </text>
        </g>
      ))}

      <line x1={500} y1={410} x2={500} y2={448} stroke="var(--color-slate-500)" markerEnd="url(#archArrow)" />

      <LayerLabel x={50} y={444} text="UI layer" />
      <rect x={50} y={450} width={900} height={90} rx={10} fill="var(--color-navy-900)" />
      <text x={500} y={490} textAnchor="middle" className="fill-white text-[15px] font-semibold">
        Advisor workspace
      </text>
      <text x={500} y={512} textAnchor="middle" className="fill-blue-200 text-[12px]">
        Household queue, signal detail, and advisor feedback capture
      </text>

      <text x={50} y={585} className="fill-slate-500 text-[12px]">
        Every layer writes to the audit store when an advisor views, confirms, or dismisses a signal.
      </text>
    </svg>
  );
}

function LayerLabel({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <text
      x={x}
      y={y}
      className="fill-slate-500 text-[11px] font-semibold uppercase"
      letterSpacing="1"
    >
      {text}
    </text>
  );
}
