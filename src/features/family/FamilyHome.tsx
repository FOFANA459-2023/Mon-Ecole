import { Award, CalendarCheck, ChevronRight, GraduationCap, NotebookPen, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { EmptyState, PageHeader, QueryError } from "@/components/common";
import { PersonAvatar } from "@/components/display";
import { ToneIcon } from "@/components/tone";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SchoolNews } from "@/features/administration/SchoolNews";
import { outOf, useFormatMark } from "@/features/grades/api";
import type { Child } from "@/lib/api/types";
import { useAuth, useIsParentOnly } from "@/lib/auth/context";
import type { Tone } from "@/lib/tones";

import { useChildren } from "./api";

function Line({ to, icon, tone, label, value }: { to: string; icon: LucideIcon; tone: Tone; label: string; value: string }) {
  return (
    <li>
      <Link
        to={to}
        className="hover:bg-muted/50 focus-visible:ring-ring flex items-center gap-3 px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <ToneIcon icon={icon} tone={tone} className="size-8" />
        <span className="min-w-0 flex-1">
          <span className="text-muted-foreground block text-xs">{label}</span>
          <span className="block text-sm font-medium">{value}</span>
        </span>
        <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
      </Link>
    </li>
  );
}

function ChildCard({ child }: { child: Child }) {
  const { t } = useTranslation();
  const formatMark = useFormatMark();
  const page = `/my-children/${child.id}`;
  const missed = [
    child.absent > 0 && t("attendance.counts.absent", { count: child.absent }),
    child.late > 0 && t("attendance.counts.late", { count: child.late }),
    child.excused > 0 && t("attendance.counts.excused", { count: child.excused }),
  ].filter(Boolean);
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-center gap-3 border-b px-4 py-4">
        <PersonAvatar name={child.full_name} photoUrl={child.card.photo_url} className="size-12" />
        <div className="min-w-0">
          <h2 className="leading-tight font-semibold">
            <Link to={page} className="hover:underline">
              {child.full_name}
            </Link>
          </h2>
          <p className="text-muted-foreground text-sm">{child.card.class_name || t("students.notEnrolled")}</p>
        </div>
      </div>
      <ul className="divide-y">
        <Line
          to={page}
          icon={CalendarCheck}
          tone={child.absent > 0 ? "red" : "navy"}
          label={t("family.thisYear")}
          value={missed.length ? missed.join(" · ") : t("family.noAbsence")}
        />
        <Line
          to={`${page}?tab=results`}
          icon={Award}
          tone="gold"
          label={child.latest ? t("family.averageOf", { term: child.latest.term_name }) : t("family.results")}
          value={
            child.latest
              ? [`${formatMark(child.latest.average)}${child.latest.out_of ? outOf(child.latest.out_of) : ""}`, child.latest.mention]
                  .filter(Boolean)
                  .join(" · ")
              : t("learning.results.notYet")
          }
        />
        <Line
          to={`${page}?tab=homework`}
          icon={NotebookPen}
          tone={child.homework_late > 0 ? "red" : "green"}
          label={t("learning.homework")}
          value={[
            t("family.homeworkDue", { count: child.homework_due }),
            child.homework_late > 0 && t("family.homeworkLate", { count: child.homework_late }),
          ]
            .filter(Boolean)
            .join(" · ")}
        />
      </ul>
    </Card>
  );
}

/** A parent's home: one card per child, and the school's news. */
export function FamilyHome() {
  const { t } = useTranslation();
  const { user, membership } = useAuth();
  const parentOnly = useIsParentOnly();
  const children = useChildren();
  if (!user || !membership) return null;
  return (
    <>
      <PageHeader
        title={parentOnly ? t("dashboard.greeting", { name: user.first_name || user.full_name }) : t("nav.myChildren")}
        description={parentOnly ? membership.school.name : t("family.hint")}
      />
      <div className="grid gap-6">
        {children.isError ? (
          <QueryError error={children.error} onRetry={() => void children.refetch()} />
        ) : children.isPending ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : children.data.length === 0 ? (
          <Card>
            <EmptyState icon={<GraduationCap className="size-8" />} title={t("family.none")}>
              {t("family.noneHint")}
            </EmptyState>
          </Card>
        ) : (
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {children.data.map((child) => (
              <ChildCard key={child.id} child={child} />
            ))}
          </div>
        )}
        {parentOnly && <SchoolNews />}
      </div>
    </>
  );
}
