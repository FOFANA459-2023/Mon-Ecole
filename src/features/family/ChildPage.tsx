import { ArrowLeft, CalendarCheck, NotebookPen } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router";

import { EmptyState, QueryError, Spinner } from "@/components/common";
import { PersonAvatar } from "@/components/display";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AttendanceSummary } from "@/features/attendance/AttendanceSummary";
import { useDueDate } from "@/features/learning/dates";
import { HomeworkStatusBadge } from "@/features/learning/HomeworkList";
import { ResultsView } from "@/features/learning/ResultsView";
import { useIsParentOnly } from "@/lib/auth/context";

import { useChildAttendance, useChildHomework, useChildren, useChildResults } from "./api";
import { StudentIdCard } from "./StudentIdCard";

const TABS = ["attendance", "results", "homework", "card"] as const;

type Loaded<T> = { data?: T; isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown };

function Loading<T>({ query, children }: { query: Loaded<T>; children: (data: T) => ReactNode }) {
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} />;
  if (query.isPending || query.data === undefined) return <Spinner className="mx-auto my-10 size-6" />;
  return <>{children(query.data)}</>;
}

function Attendance({ childId }: { childId: number }) {
  const { t } = useTranslation();
  return (
    <Loading query={useChildAttendance(childId)}>
      {(data) =>
        data.days === 0 ? (
          <Card>
            <EmptyState icon={<CalendarCheck className="size-8" />} title={t("family.noRegister")} />
          </Card>
        ) : (
          <AttendanceSummary data={data} notes={false} />
        )
      }
    </Loading>
  );
}

function Results({ childId }: { childId: number }) {
  const { t } = useTranslation();
  return (
    <Loading query={useChildResults(childId)}>{(data) => <ResultsView data={data} none={t("family.noClass")} />}</Loading>
  );
}

function Homework({ childId }: { childId: number }) {
  const { t } = useTranslation();
  const due = useDueDate();
  return (
    <Loading query={useChildHomework(childId)}>
      {(items) =>
        items.length === 0 ? (
          <Card>
            <EmptyState icon={<NotebookPen className="size-8" />} title={t("family.noHomework")} />
          </Card>
        ) : (
          <>
            {items[0].status === null && (
              <p className="text-muted-foreground mb-3 text-sm">{t("family.homeworkUnknown")}</p>
            )}
            <Card className="gap-0 overflow-hidden py-0">
              <ul className="divide-y">
                {items.map((item) => (
                  <li key={item.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                      <div className="min-w-0">
                        <p className="font-medium">{item.title}</p>
                        <p className="text-muted-foreground text-xs">
                          {item.subject_name} · {t("learning.dueAt", { date: due.full(item.due_at) })}
                        </p>
                      </div>
                      {item.status && <HomeworkStatusBadge status={item.status} />}
                    </div>
                    {item.instructions && (
                      <details className="mt-1.5 text-sm">
                        <summary className="text-primary focus-visible:ring-ring w-fit cursor-pointer rounded font-medium outline-none focus-visible:ring-2">
                          {t("learning.homeworkForm.instructions")}
                        </summary>
                        <p className="mt-1 whitespace-pre-line">{item.instructions}</p>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          </>
        )
      }
    </Loading>
  );
}

/** One child: attendance, published results, homework and the ID card. */
export function ChildPage() {
  const { t } = useTranslation();
  const childId = Number(useParams().id);
  const parentOnly = useIsParentOnly();
  const [params, setParams] = useSearchParams();
  const children = useChildren();
  const tab = TABS.find((name) => name === params.get("tab")) ?? "attendance";

  if (children.isPending) return <Spinner className="mx-auto my-10 size-6" />;
  if (children.isError) return <QueryError error={children.error} onRetry={() => void children.refetch()} />;
  const child = children.data.find((c) => c.id === childId);
  const back = (
    <Link
      to={parentOnly ? "/" : "/my-children"}
      className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1 text-sm"
    >
      <ArrowLeft className="size-4" /> {t("nav.myChildren")}
    </Link>
  );
  if (!child) {
    return (
      <>
        {back}
        <Card>
          <EmptyState title={t("family.notYours")} />
        </Card>
      </>
    );
  }
  const place = [child.card.class_name || t("students.notEnrolled"), child.card.academic_year_name].filter(Boolean);
  return (
    <>
      {back}
      <div className="mb-6 flex items-center gap-4">
        <PersonAvatar name={child.full_name} photoUrl={child.card.photo_url} className="size-14" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{child.full_name}</h1>
          <p className="text-muted-foreground text-sm">{place.join(" · ")}</p>
        </div>
      </div>
      <Tabs value={tab} onValueChange={(value) => setParams({ tab: value }, { replace: true })}>
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          {TABS.map((name) => (
            <TabsTrigger key={name} value={name}>
              {t(`family.tabs.${name}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="attendance">
          <Attendance childId={childId} />
        </TabsContent>
        <TabsContent value="results">
          <Results childId={childId} />
        </TabsContent>
        <TabsContent value="homework">
          <Homework childId={childId} />
        </TabsContent>
        <TabsContent value="card">
          <StudentIdCard card={child.card} pdfPath={`/children/${childId}/card/`} />
        </TabsContent>
      </Tabs>
    </>
  );
}
