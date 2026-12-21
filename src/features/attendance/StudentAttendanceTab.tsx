import { CalendarCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { EmptyState, QueryError, Spinner } from "@/components/common";
import { Card } from "@/components/ui/card";
import { useCurrentYear } from "@/features/academics/api";
import { ApiError } from "@/lib/api/client";

import { AttendanceSummary } from "./AttendanceSummary";
import { useStudentAttendance } from "./api";

/** The "Attendance" tab of a student's profile: this year's totals and every absence or lateness. */
export function StudentAttendanceTab({ studentId }: { studentId: number }) {
  const { t } = useTranslation();
  const year = useCurrentYear();
  const summary = useStudentAttendance(studentId, year?.id ?? null);

  if (summary.isError) {
    if (summary.error instanceof ApiError && summary.error.status === 404) {
      return (
        <Card>
          <EmptyState icon={<CalendarCheck className="size-8" />} title={t("attendance.noRegistersForStudent")} />
        </Card>
      );
    }
    return <QueryError onRetry={() => void summary.refetch()} />;
  }
  if (summary.isPending) return <Spinner className="mx-auto my-10 size-6" />;
  return <AttendanceSummary data={summary.data} />;
}
