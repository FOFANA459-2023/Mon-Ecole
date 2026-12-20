import { useTranslation } from "react-i18next";

import { PageHeader, QueryError, Spinner } from "@/components/common";

import { useMyCard } from "./api";
import { StudentIdCard } from "./StudentIdCard";

/** The student's own ID card. */
export function MyCardPage() {
  const { t } = useTranslation();
  const card = useMyCard();
  return (
    <>
      <PageHeader title={t("nav.myCard")} description={t("family.card.hint")} />
      {card.isError ? (
        <QueryError error={card.error} onRetry={() => void card.refetch()} />
      ) : card.isPending ? (
        <Spinner className="mx-auto my-10 size-6" />
      ) : (
        <StudentIdCard card={card.data} pdfPath="/my-card/pdf/" />
      )}
    </>
  );
}
