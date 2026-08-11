import { NavLink, Outlet } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

const navItems = [
  { label: "Overview", to: "/" },
  { label: "Architecture", to: "/architecture" },
];

export function MarketingLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <NavLink to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-navy-900 text-sm font-semibold text-white">
              N
            </span>
            <span className="text-sm font-semibold text-navy-900">Northstar Wealth</span>
          </NavLink>
          <nav className="flex items-center gap-6">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "text-sm font-medium text-slate-700 transition-colors hover:text-navy-900",
                    isActive && "text-navy-900",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Button asChild size="sm">
              <NavLink to="/product/practice-intelligence">Open the advisor product</NavLink>
            </Button>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
