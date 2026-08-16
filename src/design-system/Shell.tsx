import { NavLink, Outlet } from "react-router-dom";

const navItems = [
  { to: "/app", label: "Create", end: true },
  { to: "/app/proposals", label: "Proposals" },
  { to: "/pricing", label: "Pricing" },
  { to: "/settings", label: "Settings" },
];

export function Shell() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-5 py-2.5 sm:py-0 sm:h-14 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-0 sm:justify-between">
          <NavLink to="/" className="flex items-center gap-2 font-semibold text-[15px] shrink-0" style={{ fontFamily: "'Inter Tight',sans-serif" }}>
            <span
              className="inline-block w-2 h-2 rounded-full"
              style={{ background: "var(--accent)", boxShadow: "0 0 8px var(--accent)" }}
            />
            ProposalSpark
          </NavLink>
          <nav className="flex items-center gap-1 overflow-x-auto whitespace-nowrap -mx-1 px-1 sm:mx-0 sm:px-0">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors shrink-0 ${
                    isActive ? "bg-[var(--bg-hover)] text-[var(--text)]" : "text-[var(--text-dim)] hover:text-[var(--text)]"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
