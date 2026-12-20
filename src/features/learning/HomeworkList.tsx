import { Paperclip } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Badge } from "@/components/ui/badge";
import type { Homework } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { useDueDate } from "./dates";

const STYLES = {
  todo: "bg-secondary text-secondary-foreground",
  late: "bg-destructive/10 text-destructive",
  done: "bg-success/15 text-success",
};

export function HomeworkStatusBadge({ status }: { status: keyof typeof STYLES }) {
  const { t } = useTranslation();
  return (
    <Badge variant="outline" className={cn("border-transparent", STYLES[status])}>
      {t(`learning.status.${status}`)}
    </Badge>
  );
}

/** Where the signed-in student stands, or for the teacher how many have handed it in. */
export function HomeworkState({ homework }: { homework: Homework }) {
  const { t } = useTranslation();
  if (homework.status) return <HomeworkStatusBadge status={homework.status} />;
  if (homework.handed_in === null) return null;
  return (
    <span className="text-muted-foreground text-xs tabular-nums">
      {t("learning.handedIn", { done: homework.handed_in, total: homework.expected ?? 0 })}
    </span>
  );
}

/** Homework, one line each: the day it is due, what it is, and where it stands. */
export function HomeworkList({ items, showCourse = true }: { items: Homework[]; showCourse?: boolean }) {
  const { t } = useTranslation();
  const due = useDueDate();
  return (
    <ul className="divide-y">
      {items.map((h) => (
        <li key={h.id} className="hover:bg-muted/50 relative flex items-start gap-3 px-4 py-3 transition-colors sm:items-center">
          <span
            className={cn(
              "flex w-11 shrink-0 flex-col items-center rounded-md border py-1 leading-tight",
              h.status === "late" && "border-destructive/40 text-destructive",
              h.status === "done" && "text-muted-foreground",
            )}
            aria-hidden
          >
            <span className="text-base font-semibold tabular-nums">{due.dayNumber(h.due_at)}</span>
            <span className="text-[10px] uppercase">{due.monthShort(h.due_at)}</span>
          </span>
          {/* On a phone, where it stands goes under the title. */}
          <div className="flex min-w-0 flex-1 flex-col gap-x-3 gap-y-1.5 sm:flex-row sm:items-center">
            <span className="min-w-0 flex-1">
              <Link
                to={`/courses/${h.class_subject}/homework/${h.id}`}
                className="focus-visible:after:ring-ring block font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2"
              >
                {h.title}
              </Link>
              <span className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
                <span className="min-w-0">
                  {showCourse && `${h.subject_name}${h.status === null ? ` · ${h.class_name}` : ""} · `}
                  {t("learning.dueAt", { date: due.full(h.due_at) })}
                </span>
                {h.attachment_name && <Paperclip className="size-3 shrink-0" aria-label={t("learning.hasFile")} />}
              </span>
            </span>
            <span className="shrink-0">
              <HomeworkState homework={h} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
