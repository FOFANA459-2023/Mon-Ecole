import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/common";
import { useAuth } from "@/lib/auth/context";

import { SignInDesk } from "./SignInDesk";

/** The IT staff's dashboard: their work is helping people sign in, so it is there at once. */
export function SupportHome() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <>
      <PageHeader
        title={t("dashboard.greeting", { name: user?.first_name || user?.full_name })}
        description={t("signIns.hint")}
      />
      <SignInDesk />
    </>
  );
}
