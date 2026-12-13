import { ClipboardPen, Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { EmptyState, PageHeader, Pagination, QueryError, Spinner } from "@/components/common";
import { OptionSelect } from "@/components/pickers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsStudent } from "@/lib/auth/context";
import { useUrlState } from "@/lib/useUrlState";

import { useCourses, useHomeworkList } from "./api";
import { weekAhead } from "./dates";
import { HomeworkDialog } from "./HomeworkDialog";
import { HomeworkList } from "./HomeworkList";

const DEFAULTS = { show: "next", course: "", page: "1" };
const PAGE_SIZE = 25;

/** All the homework of one's courses: what is coming, or what is past. */
export function HomeworkPage() {
  const { t } = useTranslation();
  const student = useIsStudent();
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const past = filters.show === "past";
  const page = Math.max(1, Number(filters.page) || 1);
  const courses = useCourses();
  // "Coming up" starts at midnight, so what was due this morning is still there this afternoon.
  const [midnight] = useState(() => {
    const today = new Date(weekAhead().since);
    return new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7).toISOString();
  });
  const homework = useHomeworkList({
    page,
    course: filters.course,
    ...(past ? { due_to: midnight, ordering: "-due_at" } : { due_from: midnight }),
  });
  const [adding, setAdding] = useState(false);
  const managed = (courses.data ?? []).filter((c) => c.can_manage);

  return (
    <>
      <PageHeader
        title={t("learning.homework")}
        description={t(student ? "learning.homeworkPage.studentHint" : "learning.homeworkPage.staffHint")}
        actions={
          managed.length > 0 && (
            <Button onClick={() => setAdding(true)}>
              <Plus /> {t("learning.homeworkForm.new")}
            </Button>
          )
        }
      />
      <Tabs value={past ? "past" : "next"} onValueChange={(show) => setFilters({ show })} className="gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <TabsList>
            <TabsTrigger value="next">{t("learning.homeworkPage.next")}</TabsTrigger>
            <TabsTrigger value="past">{t("learning.homeworkPage.past")}</TabsTrigger>
          </TabsList>
          <OptionSelect
            className="w-full sm:w-64"
            aria-label={t("learning.course")}
            value={filters.course || null}
            onChange={(v) => setFilters({ course: v ?? "" })}
            allLabel={t("learning.allCourses")}
            options={(courses.data ?? []).map((c) => ({
              value: String(c.id),
              label: student ? c.subject_name : `${c.subject_name} · ${c.class_name}`,
            }))}
          />
        </div>
        <TabsContent value={past ? "past" : "next"}>
          <Card className="gap-0 overflow-hidden py-0">
            {homework.isError ? (
              <div className="p-4">
                <QueryError error={homework.error} onRetry={() => void homework.refetch()} />
              </div>
            ) : homework.isPending ? (
              <Spinner className="mx-auto my-10 size-6" />
            ) : homework.data.results.length === 0 ? (
              <EmptyState
                icon={<ClipboardPen className="size-8" />}
                title={t(past ? "learning.homeworkPage.nonePast" : "learning.homeworkPage.none")}
              />
            ) : (
              <>
                <HomeworkList items={homework.data.results} />
                {homework.data.count > PAGE_SIZE && (
                  <Pagination
                    page={page}
                    pageSize={PAGE_SIZE}
                    count={homework.data.count}
                    onPageChange={(next) => setFilters({ page: String(next) })}
                  />
                )}
              </>
            )}
          </Card>
        </TabsContent>
      </Tabs>
      {adding && <HomeworkDialog courses={managed} onClose={() => setAdding(false)} />}
    </>
  );
}
