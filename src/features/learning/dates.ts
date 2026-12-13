import { useTranslation } from "react-i18next";

import { isoDate } from "@/features/administration/api";
import { useAuth } from "@/lib/auth/context";
import { localeFor } from "@/lib/format";

/** Local midnight of "YYYY-MM-DD". */
export const dayOf = (iso: string) => new Date(`${iso}T00:00:00`);

export function addDays(day: Date, count: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + count);
}

/** Today and the end of the coming week, as instants for the API. Stable for the whole day, so queries cache. */
export function weekAhead(now = new Date()): { since: string; until: string } {
  const today = addDays(now, 0);
  return { since: addDays(today, -7).toISOString(), until: new Date(addDays(today, 8).getTime() - 1).toISOString() };
}

/** The six weeks (Monday first) a month is shown in. */
export function monthGrid(month: string): Date[] {
  const [year, index] = month.split("-").map(Number);
  const first = new Date(year, index - 1, 1);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  const last = new Date(year, index, 0);
  const days = (last.getTime() - start.getTime()) / 86_400_000 + 1;
  const weeks = Math.ceil(Math.round(days) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
}

/** How homework and calendar dates are written: in the school's time zone, in the reader's language. */
export function useDueDate() {
  const { i18n, t } = useTranslation();
  const timeZone = useAuth().membership?.school.timezone;
  const locale = localeFor(i18n.language);
  const part = (options: Intl.DateTimeFormatOptions, zone = timeZone) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });

  /** The school's calendar day of an instant, "YYYY-MM-DD". */
  const schoolDay = (value: string) => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    return parts.format(new Date(value));
  };
  return {
    schoolDay,
    /** "Tue 15 Dec, 08:00" */
    full: (value: string) =>
      part({ weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value)),
    /** "Today", "Tomorrow", or "Tue 15 Dec" */
    day: (value: string) => {
      const iso = value.length === 10 ? value : schoolDay(value);
      const today = new Date();
      if (iso === isoDate(today)) return t("learning.today");
      if (iso === isoDate(addDays(today, 1))) return t("learning.tomorrow");
      return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" }).format(dayOf(iso));
    },
    time: (value: string) => part({ hour: "2-digit", minute: "2-digit" }).format(new Date(value)),
    dayNumber: (value: string) => part({ day: "numeric" }).format(new Date(value)),
    monthShort: (value: string) => part({ month: "short" }).format(new Date(value)),
    long: (day: Date) => new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(day),
    monthName: (month: string) =>
      new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(dayOf(`${month}-01`)),
    weekdays: Array.from({ length: 7 }, (_, i) => {
      const day = new Date(2024, 0, 1 + i); // a Monday
      return {
        short: new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(day),
        long: new Intl.DateTimeFormat(locale, { weekday: "long" }).format(day),
      };
    }),
  };
}

/** The value of a datetime-local input for an instant, in the browser's time. */
export function toLocalInput(value: string | Date): string {
  const at = typeof value === "string" ? new Date(value) : value;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${isoDate(at)}T${pad(at.getHours())}:${pad(at.getMinutes())}`;
}
