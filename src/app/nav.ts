import {
  Award,
  BookOpen,
  BookOpenText,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardPen,
  GraduationCap,
  HeartHandshake,
  IdCard,
  KeyRound,
  Landmark,
  LayoutDashboard,
  Mail,
  MessagesSquare,
  NotebookPen,
  School,
  Settings,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import type { Tone } from "@/lib/tones";

export type ModuleKey =
  | "enrollments"
  | "students"
  | "administration"
  | "classes"
  | "subjects"
  | "teachers"
  | "finance"
  | "cashRegister"
  | "attendance"
  | "assessments"
  | "results"
  | "messages"
  | "courses"
  | "homework"
  | "forum"
  | "agenda"
  | "myResults"
  | "myCard"
  | "myChildren"
  | "signIns";

/** Menu sections, in order: the menu reads as the school's day rather than a list of modules. */
export const NAV_GROUPS = ["overview", "learning", "schoolLife", "teaching", "money", "office"] as const;
export type NavGroup = (typeof NAV_GROUPS)[number];

export type NavItem = {
  key: "dashboard" | "settings" | ModuleKey;
  group: NavGroup;
  /** The logo colour on the section's icon. */
  tone: Tone;
  to: string;
  icon: LucideIcon;
  /** Visible when the user has any of these permissions. Empty = everyone. */
  anyOf: string[];
  /** Only for students, only for staff, or only for staff who have children here (a parent who does not work
   * at the school has them on the home page). Unset = everyone. */
  only?: "student" | "staff" | "parent";
  /** Delivery phase for modules that are not built yet. */
  phase?: number;
};

// Every module of the Terms of Reference (§4), grouped by task.
export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard", group: "overview", tone: "navy", to: "/", icon: LayoutDashboard, anyOf: [] },
  {
    key: "myChildren",
    group: "overview",
    tone: "green",
    to: "/my-children",
    icon: HeartHandshake,
    anyOf: [],
    only: "parent",
  },
  { key: "messages", group: "overview", tone: "red", to: "/messages", icon: Mail, anyOf: ["messages.send"] },
  { key: "courses", group: "learning", tone: "green", to: "/courses", icon: BookOpenText, anyOf: ["learning.view"] },
  { key: "homework", group: "learning", tone: "green", to: "/homework", icon: NotebookPen, anyOf: ["learning.view"] },
  { key: "forum", group: "learning", tone: "green", to: "/forum", icon: MessagesSquare, anyOf: ["learning.view"] },
  { key: "agenda", group: "learning", tone: "green", to: "/calendar", icon: CalendarDays, anyOf: ["learning.view"] },
  { key: "myResults", group: "learning", tone: "gold", to: "/my-results", icon: Award, anyOf: ["learning.view"], only: "student" },
  { key: "myCard", group: "learning", tone: "navy", to: "/my-card", icon: IdCard, anyOf: ["learning.view"], only: "student" },
  { key: "enrollments", group: "schoolLife", tone: "navy", to: "/enrollments", icon: UserPlus, anyOf: ["enrollments.view"] },
  { key: "students", group: "schoolLife", tone: "navy", to: "/students", icon: GraduationCap, anyOf: ["students.view"] },
  {
    key: "attendance",
    group: "schoolLife",
    tone: "navy",
    to: "/attendance",
    icon: CalendarCheck,
    anyOf: ["attendance.view", "attendance.staff"],
  },
  { key: "classes", group: "teaching", tone: "gold", to: "/classes", icon: School, anyOf: ["classes.view"] },
  { key: "subjects", group: "teaching", tone: "gold", to: "/subjects", icon: BookOpen, anyOf: ["subjects.view"] },
  { key: "teachers", group: "teaching", tone: "gold", to: "/teachers", icon: Users, anyOf: ["staff.view"] },
  { key: "assessments", group: "teaching", tone: "gold", to: "/assessments", icon: ClipboardPen, anyOf: ["grades.view"] },
  { key: "results", group: "teaching", tone: "gold", to: "/results", icon: Award, anyOf: ["grades.view"] },
  { key: "finance", group: "money", tone: "green", to: "/finance", icon: Wallet, anyOf: ["finance.view"] },
  { key: "cashRegister", group: "money", tone: "green", to: "/cash-register", icon: Landmark, anyOf: ["cash.view"] },
  { key: "administration", group: "office", tone: "red", to: "/administration", icon: Building2, anyOf: ["administration.view"] },
  { key: "signIns", group: "office", tone: "red", to: "/sign-ins", icon: KeyRound, anyOf: ["users.support"] },
  {
    key: "settings",
    group: "office",
    tone: "red",
    to: "/settings",
    icon: Settings,
    anyOf: ["settings.manage", "users.manage", "audit.view"],
  },
];

/** The part of the menu a page belongs to; nothing for the dashboard and the personal pages. */
export function sectionOf(pathname: string): Pick<NavItem, "icon" | "tone"> | undefined {
  if (pathname.startsWith("/platform")) return { icon: Building2, tone: "navy" };
  return NAV_ITEMS.find((item) => item.to !== "/" && (pathname === item.to || pathname.startsWith(`${item.to}/`)));
}

export const SETTINGS_TABS = [
  { key: "school", to: "/settings/school", anyOf: [] as string[] },
  { key: "academic", to: "/settings/academic", anyOf: [] as string[] },
  { key: "users", to: "/settings/users", anyOf: ["users.manage"] },
  { key: "roles", to: "/settings/roles", anyOf: ["users.manage"] },
  { key: "audit", to: "/settings/audit", anyOf: ["audit.view"] },
] as const;
