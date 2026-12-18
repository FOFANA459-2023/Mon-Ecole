import {
  CalendarCheck,
  ChevronDown,
  ClipboardPen,
  Landmark,
  Mail,
  Megaphone,
  Receipt,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { ToneIcon } from "@/components/tone";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/context";
import type { Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";

/** The everyday tasks, one click from the dashboard. Each person only sees the ones their role allows. */
const ACTIONS: { key: string; to: string; permission: string; icon: LucideIcon; tone: Tone }[] = [
  { key: "enrol", to: "/enrollments/new", permission: "enrollments.create", icon: UserPlus, tone: "navy" },
  { key: "register", to: "/attendance", permission: "attendance.record", icon: CalendarCheck, tone: "navy" },
  { key: "marks", to: "/assessments", permission: "grades.enter", icon: ClipboardPen, tone: "gold" },
  { key: "payment", to: "/finance/payments", permission: "finance.payment.record", icon: Receipt, tone: "green" },
  { key: "cash", to: "/cash-register", permission: "cash.open", icon: Landmark, tone: "green" },
  { key: "staff", to: "/teachers", permission: "staff.create", icon: Users, tone: "gold" },
  { key: "announce", to: "/administration", permission: "administration.manage", icon: Megaphone, tone: "red" },
  { key: "message", to: "/messages?compose=new", permission: "messages.broadcast", icon: Mail, tone: "red" },
];

/** A row of them at first: the rest one tap away. */
const FIRST = 4;

export function QuickActions() {
  const { t } = useTranslation();
  const { can } = useAuth();
  const [all, setAll] = useState(false);
  const actions = ACTIONS.filter((action) => can(action.permission));
  if (actions.length === 0) return null;
  return (
    <nav aria-label={t("dashboard.quick.label")} className="mb-6">
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {(all ? actions : actions.slice(0, FIRST)).map(({ key, to, icon, tone }) => (
          <li key={key}>
            <Link
              to={to}
              className="bg-card hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-ring flex h-full items-center gap-2.5 rounded-lg border p-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2"
            >
              <ToneIcon icon={icon} tone={tone} />
              <span className="min-w-0 leading-tight">{t(`dashboard.quick.${key}`)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {actions.length > FIRST && (
        <Button variant="ghost" size="sm" className="text-primary mt-1" aria-expanded={all} onClick={() => setAll(!all)}>
          {t(all ? "common.less" : "dashboard.quick.more")}
          <ChevronDown className={cn("transition-transform", all && "rotate-180")} />
        </Button>
      )}
    </nav>
  );
}
