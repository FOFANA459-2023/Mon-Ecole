import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router";

import { useUnreadMail } from "@/features/messages/api";
import { useAuth, useIsStudent } from "@/lib/auth/context";
import { cn } from "@/lib/utils";

import type { NavItem } from "../nav";
import { useNavItems } from "./useNavItems";

const ROOM = 4;

/** The pages each kind of person opens all day. What they may not open is replaced by their next pages. */
function useMainPages(): NavItem[] {
  const { can, canAny } = useAuth();
  const student = useIsStudent();
  const items = useNavItems();
  const first: NavItem["key"][] = student
    ? ["dashboard", "courses", "homework", "messages"]
    : canAny(["staff.view", "students.create"])
      ? ["dashboard", "students", "attendance", "finance", "messages"]
      : can("learning.manage")
        ? ["dashboard", "courses", "attendance", "assessments"]
        : ["dashboard", "finance", "cashRegister", "students", "signIns", "messages"];
  const rank = (item: NavItem) => (first.includes(item.key) ? first.indexOf(item.key) : first.length);
  return [...items].sort((a, b) => rank(a) - rank(b)).slice(0, ROOM);
}

/** On phones and tablets: the main pages under the thumb, and the full menu one tap away. */
export function BottomBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation();
  const pages = useMainPages();
  const unread = useUnreadMail().data?.unread ?? 0;
  const mailInBar = pages.some((page) => page.key === "messages");
  const cell =
    "focus-visible:ring-ring relative flex h-full w-full flex-col items-center justify-center gap-1 px-0.5 text-[11px] leading-none font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset [&_svg]:size-5";
  const dot = unread > 0 && (
    <span className="bg-destructive ring-card absolute top-2 left-1/2 ml-2 size-2.5 rounded-full ring-2">
      <span className="sr-only">{t("messages.unreadCount", { count: unread })}</span>
    </span>
  );
  return (
    <nav
      aria-label={t("nav.main")}
      className="bg-card fixed inset-x-0 bottom-0 z-30 h-(--bottom-bar) border-t pb-[env(safe-area-inset-bottom,0px)] lg:hidden print:hidden"
    >
      <ul className="mx-auto flex h-full max-w-xl">
        {pages.map((page) => (
          <li key={page.key} className="min-w-0 flex-1">
            <NavLink
              to={page.to}
              end={page.to === "/"}
              className={({ isActive }) =>
                cn(
                  cell,
                  isActive
                    ? "text-primary before:bg-warning before:absolute before:top-0 before:h-[3px] before:w-10 before:rounded-b-full"
                    : "text-muted-foreground",
                )
              }
            >
              <page.icon aria-hidden />
              <span className="max-w-full truncate leading-tight">
                {t(`nav.short.${page.key}`, { defaultValue: t(`nav.${page.key}`) })}
              </span>
              {page.key === "messages" && dot}
            </NavLink>
          </li>
        ))}
        <li className="min-w-0 flex-1">
          <button type="button" onClick={onOpenMenu} aria-haspopup="dialog" className={cn(cell, "text-muted-foreground")}>
            <Menu aria-hidden />
            <span className="leading-tight">{t("nav.menu")}</span>
            {!mailInBar && dot}
          </button>
        </li>
      </ul>
    </nav>
  );
}
