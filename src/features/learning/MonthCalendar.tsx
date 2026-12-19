import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { QueryError } from "@/components/common";
import { Button } from "@/components/ui/button";
import { isoDate, shiftMonth } from "@/features/administration/api";
import type { AgendaItem } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { useAgenda } from "./api";
import { dayOf, monthGrid, useDueDate } from "./dates";

/** Homework in navy, tests and exams in gold, the school's own dates in grey: three marks, always named in
 * the day's list, so nothing depends on colour. */
type Tone = "homework" | "exam" | "school";
const DOTS: Record<Tone, string> = { homework: "bg-chart-1", exam: "bg-chart-3", school: "bg-muted-foreground/60" };
const tone = (item: AgendaItem): Tone =>
  item.type === "homework" ? "homework" : item.type === "assessment" || item.kind === "exam" ? "exam" : "school";

const linkOf = (item: AgendaItem) =>
  item.type === "homework"
    ? `/courses/${item.course}/homework/${item.id}`
    : item.type === "assessment"
      ? `/courses/${item.course}?tab=exams`
      : null;

function ItemLine({ item }: { item: AgendaItem }) {
  const { t } = useTranslation();
  const link = linkOf(item);
  const kind =
    item.type === "event" ? t(`administration.calendar.kinds.${item.kind}`) : t(`learning.agenda.${item.type}`);
  const detail = [kind, item.subject_name, item.time?.slice(0, 5)].filter(Boolean).join(" · ");
  return (
    <li className="flex items-start gap-2 py-1.5 text-sm">
      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOTS[tone(item)])} aria-hidden />
      <span className="min-w-0">
        {link ? (
          <Link to={link} className={cn("font-medium hover:underline", item.done && "text-muted-foreground line-through")}>
            {item.title}
          </Link>
        ) : (
          <span className="font-medium">{item.title}</span>
        )}
        <span className="text-muted-foreground block text-xs">
          {detail}
          {item.done && ` · ${t("learning.status.done")}`}
        </span>
      </span>
    </li>
  );
}

/** The month at a glance and, under it, what the chosen day holds. `large` writes the titles in the days. */
export function MonthCalendar({ large = false }: { large?: boolean }) {
  const { t } = useTranslation();
  const due = useDueDate();
  const today = isoDate(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const days = useMemo(() => monthGrid(month), [month]);
  const agenda = useAgenda(isoDate(days[0]), isoDate(days[days.length - 1]));

  const byDay = useMemo(() => {
    const map = new Map<string, AgendaItem[]>();
    for (const day of days) {
      const iso = isoDate(day);
      const items = (agenda.data ?? []).filter((item) => item.date <= iso && iso <= item.end_date);
      if (items.length) map.set(iso, items);
    }
    return map;
  }, [agenda.data, days]);

  const move = (by: number) => {
    const next = shiftMonth(month, by);
    setMonth(next);
    setSelected(next === today.slice(0, 7) ? today : `${next}-01`);
  };
  const chosen = byDay.get(selected) ?? [];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className={cn("font-semibold capitalize", large ? "text-lg" : "text-sm")} aria-live="polite">
          {due.monthName(month)}
        </h3>
        <div className="flex items-center gap-1">
          {month !== today.slice(0, 7) && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => {
                setMonth(today.slice(0, 7));
                setSelected(today);
              }}
            >
              {t("learning.today")}
            </Button>
          )}
          <Button variant="ghost" size="icon" className="size-8" aria-label={t("administration.calendar.previous")} onClick={() => move(-1)}>
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon" className="size-8" aria-label={t("administration.calendar.next")} onClick={() => move(1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className={cn("grid grid-cols-7", large && "overflow-hidden rounded-lg border")}>
        {due.weekdays.map((weekday) => (
          <span
            key={weekday.long}
            className={cn("text-muted-foreground py-1.5 text-center text-[11px] font-medium uppercase", large && "bg-muted/50 border-b")}
          >
            <span aria-hidden>{weekday.short}</span>
            <span className="sr-only">{weekday.long}</span>
          </span>
        ))}
        {days.map((day, index) => {
          const iso = isoDate(day);
          const items = byDay.get(iso) ?? [];
          const tones = [...new Set(items.map(tone))];
          const outside = iso.slice(0, 7) !== month;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => setSelected(iso)}
              aria-pressed={iso === selected}
              aria-current={iso === today ? "date" : undefined}
              className={cn(
                "focus-visible:ring-ring flex min-w-0 flex-col items-center gap-0.5 text-sm outline-none focus-visible:z-10 focus-visible:ring-2",
                large
                  ? cn("hover:bg-muted/50 min-h-14 p-1 sm:min-h-24 sm:items-start sm:p-1.5", index % 7 < 6 && "border-r", index < days.length - 7 && "border-b")
                  : "hover:bg-muted rounded-md py-1",
                iso === selected && (large ? "bg-accent" : "bg-accent font-semibold"),
                outside && "text-muted-foreground",
              )}
            >
              <span className="sr-only">
                {due.long(day)}
                {items.length > 0 && `, ${t("learning.agenda.items", { count: items.length })}`}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 items-center justify-center rounded-full tabular-nums",
                  iso === today && "bg-primary text-primary-foreground font-semibold",
                )}
              >
                {day.getDate()}
              </span>
              {large && (
                <span className="hidden w-full gap-0.5 text-left sm:grid">
                  {items.slice(0, 2).map((item) => (
                    <span key={`${item.type}-${item.id}`} className="flex min-w-0 items-center gap-1 text-xs">
                      <span className={cn("size-1.5 shrink-0 rounded-full", DOTS[tone(item)])} />
                      <span className="truncate">{item.title}</span>
                    </span>
                  ))}
                  {items.length > 2 && (
                    <span className="text-muted-foreground text-xs">{t("learning.agenda.more", { count: items.length - 2 })}</span>
                  )}
                </span>
              )}
              <span className={cn("flex h-1.5 gap-0.5", large && "sm:hidden")}>
                {tones.map((name) => (
                  <span key={name} className={cn("size-1.5 rounded-full", DOTS[name])} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3 border-t pt-3" aria-live="polite">
        <p className="text-sm font-medium first-letter:uppercase">{due.long(dayOf(selected))}</p>
        {agenda.isError ? (
          <QueryError error={agenda.error} onRetry={() => void agenda.refetch()} />
        ) : chosen.length ? (
          <ul className="mt-1">
            {chosen.map((item) => (
              <ItemLine key={`${item.type}-${item.id}`} item={item} />
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-1 text-sm">{agenda.isPending ? t("common.loading") : t("learning.agenda.nothing")}</p>
        )}
      </div>
      <ul className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {(["homework", "exam", "school"] as const).map((name) => (
          <li key={name} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", DOTS[name])} aria-hidden /> {t(`learning.agenda.legend.${name}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
