import { BookOpenText } from "lucide-react";
import { useTranslation } from "react-i18next";

import { EmptyState, PageHeader, QueryError, Spinner } from "@/components/common";
import { OptionSelect } from "@/components/pickers";
import { Card } from "@/components/ui/card";
import { useAuth, useIsStudent } from "@/lib/auth/context";
import { useUrlState } from "@/lib/useUrlState";

import { useCourses } from "./api";
import { CourseCard } from "./CourseCard";

const DEFAULTS = { class: "" };
const MANY = 24;

/** A student's courses; a teacher's, and those of the class they lead; every course for the Director. */
export function CoursesPage() {
  const { t } = useTranslation();
  const student = useIsStudent();
  const { user } = useAuth();
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const courses = useCourses();
  const all = courses.data ?? [];
  const classes = [...new Map(all.map((c) => [c.class_group, c.class_name])).entries()];
  const own = (teacher: number | null) => Number(teacher === user?.id);
  // A whole school of courses is shown one class at a time; a teacher sees theirs together, their own first.
  const oneClass = all.length > MANY && !all.some((c) => own(c.teacher_user));
  const chosen = filters.class || (oneClass ? String(classes[0][0]) : "");
  const shown = all
    .filter((c) => !chosen || String(c.class_group) === chosen)
    .sort((a, b) => own(b.teacher_user) - own(a.teacher_user));

  return (
    <>
      <PageHeader
        title={t("learning.courses")}
        description={t(student ? "learning.coursesPage.studentHint" : "learning.coursesPage.staffHint")}
        actions={
          !student &&
          classes.length > 1 && (
            <OptionSelect
              className="w-52"
              aria-label={t("classes.chooseClass")}
              value={chosen || null}
              onChange={(v) => setFilters({ class: v ?? "" })}
              allLabel={oneClass ? undefined : t("classes.allClasses")}
              options={classes.map(([id, name]) => ({ value: String(id), label: name }))}
            />
          )
        }
      />
      {courses.isError ? (
        <QueryError error={courses.error} onRetry={() => void courses.refetch()} />
      ) : courses.isPending ? (
        <Spinner className="mx-auto my-10 size-6" />
      ) : all.length === 0 ? (
        <Card>
          <EmptyState icon={<BookOpenText className="size-8" />} title={t("learning.coursesPage.none")}>
            {t(student ? "learning.coursesPage.noneStudent" : "learning.coursesPage.noneStaff")}
          </EmptyState>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </>
  );
}
