import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";

import { PageHeader } from "@/components/common";
import { TabNav } from "@/components/TabNav";
import { useAuth } from "@/lib/auth/context";

const TABS = [
  { key: "registers", to: "/attendance", end: true, anyOf: [] as string[] },
  { key: "reports", to: "/attendance/reports", end: false, anyOf: [] as string[] },
  { key: "alerts", to: "/attendance/alerts", end: false, anyOf: ["attendance.view"] },
  { key: "staff", to: "/attendance/staff", end: false, anyOf: ["attendance.staff"] },
];

export function AttendanceLayout() {
  const { t } = useTranslation();
  const { canAny } = useAuth();
  return (
    <>
      <PageHeader title={t("attendance.title")} description={t("attendance.subtitle")} />
      <TabNav
        label={t("attendance.title")}
        tabs={TABS.filter((tab) => tab.anyOf.length === 0 || canAny(tab.anyOf)).map((tab) => ({
          to: tab.to, end: tab.end,
          label: t(`attendance.tabs.${tab.key}`),
        }))}
      />
      <Outlet />
    </>
  );
}
