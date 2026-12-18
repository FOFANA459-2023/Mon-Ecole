import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";

import { PageHeader } from "@/components/common";
import { TabNav } from "@/components/TabNav";
import { useAuth } from "@/lib/auth/context";

const TABS: { key: string; to: string; end: boolean; anyOf?: string[] }[] = [
  { key: "announcements", to: "/administration", end: true },
  { key: "calendar", to: "/administration/calendar", end: false },
  { key: "departments", to: "/administration/departments", end: false },
  { key: "documents", to: "/administration/documents", end: false },
  { key: "reports", to: "/administration/reports", end: false, anyOf: ["reports.view"] },
];

/** Administration (ToR §16): announcements, the school calendar, departments, official documents, reports. */
export function AdministrationLayout() {
  const { t } = useTranslation();
  const { canAny } = useAuth();
  return (
    <>
      <PageHeader title={t("administration.title")} description={t("administration.subtitle")} />
      <TabNav
        label={t("administration.title")}
        tabs={TABS.filter((tab) => !tab.anyOf || canAny(tab.anyOf)).map((tab) => ({
          to: tab.to, end: tab.end,
          label: t(`administration.tabs.${tab.key}`),
        }))}
      />
      <Outlet />
    </>
  );
}
