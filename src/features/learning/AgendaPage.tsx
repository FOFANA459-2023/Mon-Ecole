import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/common";
import { Card, CardContent } from "@/components/ui/card";
import { useIsStudent } from "@/lib/auth/context";

import { MonthCalendar } from "./MonthCalendar";

/** The signed-in person's calendar: homework and exams of their courses, and the school's dates. */
export function AgendaPage() {
  const { t } = useTranslation();
  const student = useIsStudent();
  return (
    <>
      <PageHeader
        title={t("learning.agenda.title")}
        description={t(student ? "learning.agenda.studentHint" : "learning.agenda.staffHint")}
      />
      <Card>
        <CardContent>
          <MonthCalendar large />
        </CardContent>
      </Card>
    </>
  );
}
