import { useTranslation } from "react-i18next";

import { isoDate } from "@/features/administration/api";
import { addDays, dayOf, useDueDate } from "@/features/learning/dates";
import { useAuth } from "@/lib/auth/context";
import { localeFor } from "@/lib/format";

/** How a mailbox writes dates: the hour today, the weekday this week, then the date; and the full date once open. */
export function useMailDates() {
  const { i18n, t } = useTranslation();
  const timeZone = useAuth().membership?.school.timezone;
  const { schoolDay } = useDueDate();
  const locale = localeFor(i18n.language);
  const format = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(new Date(value));
  const time: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  const today = schoolDay(new Date().toISOString());
  const before = (days: number) => isoDate(addDays(dayOf(today), -days));

  return {
    short: (value: string) => {
      const day = schoolDay(value);
      if (day === today) return format(value, time);
      if (day > before(7)) return format(value, { weekday: "short", ...time });
      if (day.slice(0, 4) === today.slice(0, 4)) return format(value, { day: "numeric", month: "short" });
      return format(value, { day: "2-digit", month: "2-digit", year: "numeric" });
    },
    full: (value: string) =>
      format(value, { weekday: "short", day: "numeric", month: "long", year: "numeric", ...time }),
    /** The heading a message comes under in a list. */
    period: (value: string) => {
      const day = schoolDay(value);
      if (day >= today) return t("messages.periods.today");
      if (day === before(1)) return t("messages.periods.yesterday");
      if (day > before(7)) return t("messages.periods.week");
      if (day > before(31)) return t("messages.periods.month");
      return t("messages.periods.older");
    },
  };
}
