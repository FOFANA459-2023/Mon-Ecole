import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router";

import { cn } from "@/lib/utils";

/** The pages of one section, side by side. On a phone the bar scrolls: the open page is brought into view. */
export function TabNav({ label, tabs }: { label: string; tabs: { to: string; label: string; end?: boolean }[] }) {
  const bar = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const nav = bar.current;
    const open = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (nav && open) nav.scrollLeft = open.offsetLeft - (nav.clientWidth - open.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav
      ref={bar}
      aria-label={label}
      className="scroll-hint relative mb-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b [--hint:var(--background)] [scrollbar-width:none]"
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            cn(
              "focus-visible:ring-ring -mb-px rounded-t-md border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
              isActive
                ? "border-warning text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
