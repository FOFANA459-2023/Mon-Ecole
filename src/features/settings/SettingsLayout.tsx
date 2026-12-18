import { useTranslation } from "react-i18next";
import { Navigate, Outlet } from "react-router";

import { PageHeader } from "@/components/common";
import { TabNav } from "@/components/TabNav";

import { useVisibleSettingsTabs } from "./useVisibleSettingsTabs";

export function SettingsLayout() {
  const { t } = useTranslation();
  const tabs = useVisibleSettingsTabs();
  return (
    <>
      <PageHeader title={t("settings.title")} description={t("settings.subtitle")} />
      <TabNav
        label={t("settings.title")}
        tabs={tabs.map((tab) => ({
          to: tab.to,
          label: t(`settings.tabs.${tab.key}`),
        }))}
      />
      <Outlet />
    </>
  );
}

export function SettingsIndexRedirect() {
  const tabs = useVisibleSettingsTabs();
  return <Navigate to={tabs[0]?.to ?? "/"} replace />;
}
