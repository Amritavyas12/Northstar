import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  FlaskConical,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  Sliders,
  UserSearch,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MetricTile } from "@/components/design/MetricTile";
import { SegmentedControl } from "@/components/design/SegmentedControl";
import { getAll as getAllHouseholds } from "@/data/access/householdRepository";
import { DemoScenarioSelector } from "@/components/product/DemoScenarioSelector";

const railItems = [
  { label: "Practice Intelligence", to: "/product/practice-intelligence", icon: LayoutDashboard },
  { label: "Book of Business", to: "/product/book-of-business", icon: Users },
  { label: "Client Intelligence", to: "/product/client-intelligence", icon: UserSearch },
  { label: "What If Simulator", to: "/product/what-if", icon: Sliders },
  { label: "Model Explorer", to: "/product/model-explorer", icon: FlaskConical },
  { label: "AI Controls", to: "/product/ai-controls", icon: ShieldCheck },
  { label: "Model Monitoring", to: "/product/model-monitoring", icon: Activity },
  { label: "Feedback Analytics", to: "/product/feedback-analytics", icon: MessageSquare },
];

const todayLabel = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
}).format(new Date());

const householdCount = getAllHouseholds().length;

export function ProductLayout() {
  const [scope, setScope] = useState("mine");

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-64 shrink-0 flex-col gap-6 border-r border-slate-100 bg-white p-4">
        <div className="flex items-center gap-2 px-2 py-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-navy-900 text-sm font-semibold text-white">
            N
          </span>
          <span className="text-sm font-semibold text-navy-900">Northstar Wealth</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {railItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100",
                  isActive && "bg-navy-900 text-white hover:bg-navy-900",
                )
              }
            >
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <MetricTile
          label="Households in book"
          value={householdCount.toLocaleString("en-US")}
          description="From the synthetic dataset under src/data/generated"
        />
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <SegmentedControl
              ariaLabel="Book scope"
              value={scope}
              onChange={setScope}
              options={[
                { value: "mine", label: "My book" },
                { value: "firm", label: "Firm" },
              ]}
            />
            <DemoScenarioSelector />
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-navy-900">Alex Morgan, Financial Advisor</p>
            <p className="text-xs text-slate-500">{todayLabel}</p>
          </div>
        </header>
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
