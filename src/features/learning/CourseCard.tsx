import { Award, CalendarClock, ClipboardPen, Mail, MessagesSquare, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { PersonAvatar } from "@/components/display";
import { plainScore } from "@/features/grades/api";
import type { Course } from "@/lib/api/types";
import { useIsStudent } from "@/lib/auth/context";
import { cn } from "@/lib/utils";

import { useDueDate } from "./dates";

const TONES = ["bg-course-1", "bg-course-2", "bg-course-3"];

/** A subject keeps its colour everywhere: it comes from its code, not from its place in the list. */
function courseTone(code: string): string {
  let sum = 0;
  for (const letter of code) sum = (sum * 46 + letter.charCodeAt(0)) % 101;
  return TONES[sum % TONES.length];
}

function Row({ label, strong, children }: { label: string; strong?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-baseline gap-3 text-sm">
      <dt className="text-muted-foreground w-18 shrink-0">{label}</dt>
      <dd className={cn("min-w-0 flex-1 truncate", strong ? "font-medium" : "text-muted-foreground")}>{children}</dd>
    </div>
  );
}

function Part({ to, icon: Icon, label, count = 0 }: { to: string; icon: LucideIcon; label: string; count?: number }) {
  return (
    <li className="min-w-0 flex-1">
      <Link
        to={to}
        className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring relative z-10 flex flex-col items-center gap-1 px-1 py-2.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
      >
        <span className="relative">
          <Icon className="size-4.5" aria-hidden />
          {count > 0 && (
            <span className="bg-primary text-primary-foreground absolute -top-1.5 left-3 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-semibold tabular-nums">
              {count}
            </span>
          )}
        </span>
        <span className="max-w-full truncate">{label}</span>
      </Link>
    </li>
  );
}

/** A course: the subject, who teaches it, what comes next, and a way straight into each part of it. Marks are
 * only behind "Grades": a card is seen by whoever looks over the student's shoulder. */
export function CourseCard({ course }: { course: Course }) {
  const { t } = useTranslation();
  const student = useIsStudent();
  const due = useDueDate();
  const at = `/courses/${course.id}`;
  return (
    <article className="bg-card hover:border-primary/40 relative flex flex-col overflow-hidden rounded-xl border shadow-sm transition-[border-color,box-shadow] hover:shadow-md">
      <div className={cn("h-1", courseTone(course.subject_code))} aria-hidden />
      <div className="bg-accent/60 px-4 pt-3.5 pb-3">
        <h3 className="text-primary text-lg leading-snug font-semibold text-balance">
          <Link
            to={at}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-ring outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset"
          >
            {course.subject_name}
          </Link>
        </h3>
        {!student && (
          <p className="text-muted-foreground mt-0.5 truncate text-sm">
            {course.class_name} · {course.students} {t("learning.studentsLabel", { count: course.students })}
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
        <Row label={t("learning.homework")} strong={course.next_homework !== null}>
          {course.next_homework
            ? `${due.day(course.next_homework.due_at)} · ${course.next_homework.title}`
            : t("learning.card.noHomework")}
        </Row>
        <Row label={t("learning.exam")} strong={course.next_exam !== null}>
          {course.next_exam ? `${due.day(course.next_exam.date)} · ${course.next_exam.name}` : t("learning.card.noExam")}
        </Row>
        <Row label={t("learning.forum")} strong={course.unanswered > 0}>
          {course.unanswered > 0 ? t("learning.card.waiting", { count: course.unanswered }) : t("learning.card.noQuestion")}
        </Row>
      </dl>
      <ul aria-label={t("learning.card.shortcuts", { name: course.subject_name })} className="flex border-t">
        <Part to={at} icon={ClipboardPen} label={t("learning.homework")} count={course.homework_this_week} />
        <Part to={`${at}?tab=exams`} icon={CalendarClock} label={t("learning.exams")} />
        {student && <Part to={`${at}?tab=grades`} icon={Award} label={t("learning.grades")} />}
        <Part to={`${at}?tab=forum`} icon={MessagesSquare} label={t("learning.forum")} count={course.unanswered} />
        {student && course.teacher_user !== null && (
          <Part to={`/messages?compose=${course.teacher_user}`} icon={Mail} label={t("learning.card.write")} />
        )}
      </ul>
    </article>
  );
}
