import { MessagesSquare, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { EmptyState, PageHeader, Pagination, QueryError, Spinner } from "@/components/common";
import { SearchInput } from "@/components/display";
import { OptionSelect } from "@/components/pickers";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useIsStudent } from "@/lib/auth/context";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useUrlState } from "@/lib/useUrlState";

import { useCourses, useTopics } from "./api";
import { TopicDialog } from "./TopicDialog";
import { TopicList } from "./TopicList";

const DEFAULTS = { in: "", show: "", search: "", page: "1" };
const PAGE_SIZE = 25;
const SCHOOL = "school";

/** Questions and answers between students and teachers: in each course, and for the whole school. */
export function ForumPage() {
  const { t } = useTranslation();
  const student = useIsStudent();
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [search, setSearch] = useState(filters.search);
  const debounced = useDebouncedValue(search.trim(), 300);
  const [asking, setAsking] = useState(false);
  const courses = useCourses();
  const page = Math.max(1, Number(filters.page) || 1);
  const topics = useTopics({
    page,
    show: filters.show,
    search: filters.search,
    ...(filters.in === SCHOOL ? { scope: SCHOOL } : { course: filters.in }),
  });
  useEffect(() => {
    if (debounced !== filters.search) setFilters({ search: debounced });
  }, [debounced, filters.search, setFilters]);

  return (
    <>
      <PageHeader
        title={t("learning.forum")}
        description={t(student ? "learning.forumPage.studentHint" : "learning.forumPage.staffHint")}
        actions={
          <Button onClick={() => setAsking(true)}>
            <Plus /> {t("learning.topicForm.new")}
          </Button>
        }
      />
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_14rem_14rem]">
        <SearchInput value={search} onChange={setSearch} placeholder={t("learning.forumPage.search")} />
        <OptionSelect
          aria-label={t("learning.topicForm.where")}
          value={filters.in || null}
          onChange={(v) => setFilters({ in: v ?? "" })}
          allLabel={t("learning.forumPage.everywhere")}
          options={[
            { value: SCHOOL, label: t("learning.forumPage.school") },
            ...(courses.data ?? []).map((c) => ({
              value: String(c.id),
              label: student ? c.subject_name : `${c.subject_name} · ${c.class_name}`,
            })),
          ]}
        />
        <OptionSelect
          aria-label={t("learning.forumPage.show")}
          value={filters.show || null}
          onChange={(v) => setFilters({ show: v ?? "" })}
          allLabel={t("learning.forumPage.all")}
          options={[
            { value: "unanswered", label: t("learning.forumPage.unanswered") },
            { value: "mine", label: t("learning.forumPage.mine") },
          ]}
        />
      </div>
      <Card className="gap-0 overflow-hidden py-0">
        {topics.isError ? (
          <div className="p-4">
            <QueryError error={topics.error} onRetry={() => void topics.refetch()} />
          </div>
        ) : topics.isPending ? (
          <Spinner className="mx-auto my-10 size-6" />
        ) : topics.data.results.length === 0 ? (
          <EmptyState icon={<MessagesSquare className="size-8" />} title={t("learning.forumPage.none")}>
            {!filters.search && !filters.show && t("learning.forumPage.noneHint")}
          </EmptyState>
        ) : (
          <>
            <TopicList items={topics.data.results} />
            {topics.data.count > PAGE_SIZE && (
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                count={topics.data.count}
                onPageChange={(next) => setFilters({ page: String(next) })}
              />
            )}
          </>
        )}
      </Card>
      {asking && <TopicDialog courses={courses.data ?? []} onClose={() => setAsking(false)} />}
    </>
  );
}
