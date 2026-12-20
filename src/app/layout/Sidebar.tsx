import { Building2, Check, ChevronDown, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useLocation, useNavigate } from "react-router";

import { BrandMark } from "@/components/common";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useUnreadMail } from "@/features/messages/api";
import type { SchoolSummary } from "@/lib/api/types";
import { useAuth, useIsStudent } from "@/lib/auth/context";
import { initials } from "@/lib/format";
import { roleName } from "@/lib/roles";
import { TONE_TEXT } from "@/lib/tones";
import { cn } from "@/lib/utils";

import { NAV_GROUPS } from "../nav";
import { useNavItems } from "./useNavItems";

function SchoolBadge({ school, className }: { school: SchoolSummary; className?: string }) {
  if (school.logo_url) {
    return <img src={school.logo_url} alt="" className={cn("size-8 rounded-md bg-white object-contain", className)} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-sidebar-primary text-sidebar-primary-foreground flex size-8 items-center justify-center rounded-md text-xs font-semibold",
        className,
      )}
    >
      {initials(school.name)}
    </span>
  );
}

function SchoolSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { user, membership, selectSchool } = useAuth();
  const student = useIsStudent();
  const navigate = useNavigate();
  if (!user || !membership) return null;
  const school = membership.school;
  const multiple = user.memberships.length > 1;

  const trigger = (
    <div className="flex min-w-0 items-center gap-2.5">
      <SchoolBadge school={school} />
      <div className="min-w-0 flex-1 text-left">
        <p className="line-clamp-2 text-sm leading-tight font-medium" title={school.name}>
          {school.name}
        </p>
        <p className="text-sidebar-foreground/70 mt-0.5 text-xs leading-tight">
          {student ? t("people.roles.student") : membership.roles.map((r) => roleName(r.name, t)).join(", ")}
        </p>
      </div>
    </div>
  );

  if (!multiple) return <div className="rounded-lg px-2 py-2">{trigger}</div>;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="hover:bg-sidebar-accent focus-visible:ring-sidebar-ring flex w-full items-center gap-2 rounded-lg px-2 py-2 outline-none focus-visible:ring-2"
      >
        <span className="sr-only">{t("nav.switchSchool")}</span>
        <div className="min-w-0 flex-1">{trigger}</div>
        <ChevronsUpDown className="text-sidebar-foreground/60 size-4 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>{t("nav.switchSchool")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.memberships.map((m) => (
          <DropdownMenuItem
            key={m.school.id}
            onSelect={() => {
              if (m.school.id !== school.id) {
                selectSchool(m.school.id);
                navigate("/");
                onNavigate?.();
              }
            }}
          >
            <span className="truncate">{m.school.name}</span>
            {m.school.id === school.id && <Check className="ml-auto size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
    "focus-visible:ring-sidebar-ring outline-none focus-visible:ring-2",
    isActive
      ? // The gold edge marks where you are.
        "bg-sidebar-accent text-sidebar-accent-foreground before:bg-sidebar-primary font-medium before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full"
      : "text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
  );

/** Up to this many pages, the whole menu fits a laptop's screen and every section stays open. */
const FITS = 13;
const OPEN_KEY = "monecole:menu";

/** The sections a person opened stay open the next time. */
function useOpenSections() {
  const [open, setOpen] = useState<string[]>(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(OPEN_KEY) ?? "null");
      return Array.isArray(stored) ? stored.map(String) : ["schoolLife"];
    } catch {
      return ["schoolLife"];
    }
  });
  const toggle = (group: string) => {
    const next = open.includes(group) ? open.filter((g) => g !== group) : [...open, group];
    setOpen(next);
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify(next));
    } catch {
      // Private browsing: the menu still works, it just starts afresh.
    }
  };
  return { open, toggle };
}

const headingClass = "flex w-full items-center gap-2 rounded-md px-3 pt-2 pb-1.5 text-xs font-semibold";

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const unreadMail = useUnreadMail().data?.unread ?? 0;
  const items = useNavItems();
  const { open, toggle } = useOpenSections();
  const folds = items.length > FITS;
  const here = items.find((item) => item.to !== "/" && (pathname === item.to || pathname.startsWith(`${item.to}/`)));

  return (
    <div className="on-navy flex h-full flex-col">
      <div aria-hidden="true" className="brand-line h-1 shrink-0" />
      <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
        <BrandMark className="size-9" />
        <span className="text-lg font-semibold tracking-tight text-white">{t("app.name")}</span>
      </div>
      {user?.is_platform_admin && (
        <div className="px-3 pb-2">
          <NavLink to="/platform" onClick={onNavigate} className={linkClass}>
            <Building2 className="size-4 shrink-0" />
            <span className="flex-1 truncate">{t("nav.platform")}</span>
          </NavLink>
        </div>
      )}
      <div className="px-3 pb-3">
        <SchoolSwitcher onNavigate={onNavigate} />
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-6" aria-label={t("nav.menu")}>
        {NAV_GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group);
          if (groupItems.length === 0) return null;
          const heading = group === "overview" ? undefined : `nav-${group}`;
          // The section you are in always shows its pages.
          const folding = folds && heading !== undefined && here?.group !== group;
          const shown = !folding || open.includes(group);
          return (
            <div key={group} className="mb-2 last:mb-0">
              {heading &&
                (folding ? (
                  <button
                    type="button"
                    id={heading}
                    aria-expanded={shown}
                    onClick={() => toggle(group)}
                    className={cn(
                      headingClass,
                      "text-sidebar-foreground/75 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/40 focus-visible:ring-sidebar-ring cursor-pointer transition-colors outline-none focus-visible:ring-2",
                    )}
                  >
                    <span className="flex-1 text-left">{t(`nav.groups.${group}`)}</span>
                    <ChevronDown className={cn("size-4 transition-transform", !shown && "-rotate-90")} aria-hidden />
                  </button>
                ) : (
                  <p id={heading} className={cn(headingClass, "text-sidebar-foreground/75")}>
                    {t(`nav.groups.${group}`)}
                  </p>
                ))}
              {shown && (
                <ul className="grid gap-0.5" aria-labelledby={heading}>
                  {groupItems.map((item) => (
                    <li key={item.key}>
                      <NavLink to={item.to} end={item.to === "/"} onClick={onNavigate} className={linkClass}>
                        <item.icon className={cn("size-4 shrink-0", TONE_TEXT[item.tone])} aria-hidden />
                        <span className="flex-1 truncate">{item.label ?? t(`nav.${item.key}`)}</span>
                        {item.key === "messages" && unreadMail > 0 && (
                          <span
                            className="bg-sidebar-primary text-sidebar-primary-foreground min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] leading-none font-semibold tabular-nums"
                            aria-label={t("messages.unreadCount", { count: unreadMail })}
                          >
                            {unreadMail > 99 ? "99+" : unreadMail}
                          </span>
                        )}
                        {item.phase && (
                          <span
                            aria-hidden="true"
                            className="text-sidebar-foreground/80 rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium"
                          >
                            P{item.phase}
                          </span>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
