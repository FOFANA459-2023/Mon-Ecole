import { useTranslation } from "react-i18next";

import { PageHeader } from "@/components/common";

import { SignInDesk } from "./SignInDesk";

export function SignInsPage() {
  const { t } = useTranslation();
  return (
    <>
      <PageHeader title={t("signIns.title")} description={t("signIns.hint")} />
      <SignInDesk />
    </>
  );
}
