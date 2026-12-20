import { useTranslation } from "react-i18next";

import { PageHeader, QueryError, Spinner } from "@/components/common";

import { useMyResults } from "./api";
import { ResultsView } from "./ResultsView";

/** The student's own published marks. */
export function MyResultsPage() {
  const { t } = useTranslation();
  const query = useMyResults();
  if (query.isPending) return <Spinner className="mx-auto my-10 size-6" />;
  return (
    <>
      <PageHeader title={t("learning.results.title")} description={t("learning.results.hint")} />
      {query.isError ? (
        <QueryError error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <ResultsView data={query.data} none={t("learning.results.none")} linked />
      )}
    </>
  );
}
