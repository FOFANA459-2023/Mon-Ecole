import { CalendarClock, ClipboardPen, Mail, MessagesSquare, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { PersonAvatar } from "@/components/display";
import { outOf, plainScore, useFormatMark } from "@/features/grades/api";
import type { Course } from "@/lib/api/types";
import { useIsStudent } from "@/lib/auth/context";
import { cn } from "@/lib/utils";

import { useDueDate } from "./dates";

const TONES = ["bg-course-1", "bg-course-2", "bg-course-3", "bg-course-4", "bg-course-5", "bg-course-6"];

/** A subject keeps its colour everywhere: it comes from its code, not from its place in the list. */
function courseTone(code: string): string {
  let sum = 0;
  for (const letter of code) sum = (sum * 46 + letter.charCodeAt(0)) % 101;
  return TONES[sum % TONES.length];
}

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

function Shortcut({ to, icon: Icon, label, count = 0 }: { to: string; icon: LucideIcon; label: string; count?: number }) {
  return (
    <li className="flex-1">
      <Link
        to={to}
        aria-label={count > 0 ? `${label} (${count})` : label}
        title={label}
        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring relative z-10 flex h-10 items-center justify-center gap-1.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <Icon className="size-4" aria-hidden />
        {count > 0 && <span className="text-foreground text-xs font-semibold tabular-nums">{count}</span>}
      </Link>
    </li>
  );
}

/** A course: the subject on its own colour with the mark in the corner, as on a corrected paper; then who
 * teaches it, what comes next, and a way straight into each part of it. */
export function CourseCard({ course }: { course: Course }) {
  const { t } = useTranslation();
  const student = useIsStudent();
  const formatMark = useFormatMark();
  const due = useDueDate();
  const at = `/courses/${course.id}`;
  return (
    <article className="bg-card hover:border-primary/40 relative flex flex-col overflow-hidden rounded-xl border shadow-sm transition-[border-color,box-shadow] hover:shadow-md">
      <div className={cn("flex min-h-24 items-start justify-between gap-3 p-4 text-white", courseTone(course.subject_code))}>
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-white/80">{course.subject_code}</p>
          <h3 className="mt-0.5 text-lg leading-snug font-semibold text-balance">
            <Link
              to={at}
              className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {course.subject_name}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-sm text-white/80">{course.class_name}</p>
        </div>
        {student ? (
          <p className="shrink-0 text-right leading-none">
            <span className="text-2xl font-semibold tabular-nums">
              {course.mark === null ? "—" : formatMark(course.mark, 1)}
            </span>
            {course.mark_out_of && <span className="text-sm text-white/80">{outOf(course.mark_out_of)}</span>}
            <span className="mt-1.5 block text-[11px] text-white/80">
              {course.mark === null ? t("learning.noMark") : course.mark_term}
            </span>
          </p>
        ) : (
          <p className="shrink-0 text-right leading-none">
            <span className="text-2xl font-semibold tabular-nums">{course.students}</span>
            <span className="mt-1.5 block text-[11px] text-white/80">{t("learning.studentsLabel", { count: course.students })}</span>
          </p>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-2.5 px-4 pt-3.5">
        <PersonAvatar name={course.teacher_name || "?"} className="size-8" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-medium">{course.teacher_name || t("learning.noTeacher")}</p>
          <p className="text-muted-foreground truncate text-xs">
            {t("learning.coefficient", { value: plainScore(course.coefficient) })}
            {course.weekly_hours !== null && ` · ${t("learning.card.hours", { value: plainScore(course.weekly_hours) })}`}
          </p>
        </div>
      </div>
      <dl className="grid flex-1 grid-cols-[minmax(0,1fr)] content-start gap-1.5 px-4 py-3.5">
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
      <ul aria-label={t("learning.card.shortcuts", { name: course.subject_name })} className="flex divide-x border-t">
        <Shortcut to={at} icon={ClipboardPen} label={t("learning.homework")} count={course.homework_this_week} />
        <Shortcut to={`${at}?tab=exams`} icon={CalendarClock} label={t("learning.coursePage.exams")} />
        <Shortcut to={`${at}?tab=forum`} icon={MessagesSquare} label={t("learning.forum")} count={course.unanswered} />
        {student && course.teacher_user !== null && (
          <Shortcut
            to={`/messages?compose=${course.teacher_user}`}
            icon={Mail}
            label={t("learning.coursePage.write")}
          />
        )}
      </ul>
    </article>
  );
}
