import { CalendarClock, ClipboardPen, MessagesSquare, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { outOf, plainScore, useFormatMark } from "@/features/grades/api";
import type { Course } from "@/lib/api/types";
import { useIsStudent } from "@/lib/auth/context";
import { cn } from "@/lib/utils";

import { useDueDate } from "./dates";

function Row({ icon: Icon, label, strong, children }: { icon: LucideIcon; label: string; strong?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-baseline gap-2 text-sm">
      <dt className="text-muted-foreground flex w-24 shrink-0 items-center gap-1.5 text-xs">
        <Icon className="size-3.5 shrink-0 self-center" aria-hidden /> {label}
      </dt>
      <dd className={cn("min-w-0 flex-1 truncate", strong ? "font-medium" : "text-muted-foreground")}>{children}</dd>
    </div>
  );
}

/** A course, laid out like the label of an exercise book: the subject and its teacher, the mark in the corner
 * as on a corrected paper, and below the rule what comes next. */
export function CourseCard({ course }: { course: Course }) {
  const { t } = useTranslation();
  const student = useIsStudent();
  const formatMark = useFormatMark();
  const due = useDueDate();
  return (
    <article className="bg-card hover:border-primary/40 focus-within:border-primary/40 relative flex flex-col rounded-xl border p-4 shadow-sm transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="leading-snug font-semibold">
            <Link to={`/courses/${course.id}`} className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring">
              {course.subject_name}
            </Link>
          </h3>
          <p className="text-muted-foreground mt-0.5 truncate text-sm">
            {student ? course.teacher_name || t("learning.noTeacher") : course.class_name}
          </p>
        </div>
        {student ? (
          <p className="shrink-0 text-right leading-none">
            <span className={cn("text-2xl font-semibold tabular-nums", course.mark === null && "text-muted-foreground/50")}>
              {course.mark === null ? "—" : formatMark(course.mark, 1)}
            </span>
            {course.mark_out_of && <span className="text-muted-foreground text-sm">{outOf(course.mark_out_of)}</span>}
            <span className="text-muted-foreground mt-1 block text-[11px]">
              {course.mark === null ? t("learning.noMark") : course.mark_term}
            </span>
          </p>
        ) : (
          <p className="shrink-0 text-right leading-none">
            <span className="text-2xl font-semibold tabular-nums">{course.students}</span>
            <span className="text-muted-foreground mt-1 block text-[11px]">{t("learning.studentsLabel", { count: course.students })}</span>
          </p>
        )}
      </div>
      <dl className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-1.5 border-t pt-3">
        <Row icon={ClipboardPen} label={t("learning.homework")} strong={course.next_homework !== null}>
          {course.next_homework
            ? `${due.day(course.next_homework.due_at)} · ${course.next_homework.title}`
            : t("learning.card.noHomework")}
        </Row>
        <Row icon={CalendarClock} label={t("learning.exam")} strong={course.next_exam !== null}>
          {course.next_exam ? `${due.day(course.next_exam.date)} · ${course.next_exam.name}` : t("learning.card.noExam")}
        </Row>
        <Row icon={MessagesSquare} label={t("learning.forum")} strong={course.unanswered > 0}>
          {course.unanswered > 0 ? t("learning.card.waiting", { count: course.unanswered }) : t("learning.card.noQuestion")}
        </Row>
      </dl>
      <span className="sr-only">{t("learning.coefficient", { value: plainScore(course.coefficient) })}</span>
    </article>
  );
}
