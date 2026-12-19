import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";

import { PageHeader } from "@/components/common";
import { TabNav } from "@/components/TabNav";

const FINANCE_TABS = [
  { key: "invoices", to: "/finance/invoices" },
  { key: "payments", to: "/finance/payments" },
  { key: "expenses", to: "/finance/expenses" },
  { key: "fees", to: "/finance/fees" },
  { key: "discounts", to: "/finance/discounts" },
  { key: "reports", to: "/finance/reports" },
] as const;

export function FinanceLayout() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("finance.title")} description={t("finance.subtitle")} />
      <TabNav
        label={t("finance.title")}
        tabs={FINANCE_TABS.map((tab) => ({
          to: tab.to,
          label: t(`finance.tabs.${tab.key}`),
        }))}
      />
      <Outlet />
    </>
  );
}
