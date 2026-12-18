import { useTranslation } from "react-i18next";

import { TabNav } from "@/components/TabNav";

const TABS = [
  { key: "classes", to: "/results", end: true },
  { key: "reports", to: "/results/reports", end: false },
];

/** Results & report cards: a class's results, and the academic reports. */
export function ResultsTabs() {
  const { t } = useTranslation();
  return (
    <TabNav
      label={t("grades.resultsTitle")}
      tabs={TABS.map((tab) => ({ to: tab.to, end: tab.end, label: t(`grades.tabs.${tab.key}`) }))}
    />
  );
}
