import { Award } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { EmptyState, PageHeader, QueryError, Spinner } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { outOf, plainScore, useFormatMark } from "@/features/grades/api";

import { useMyResults } from "./api";

/** The student's published marks: each term's average and rank, then every subject term by term. */
export function MyResultsPage() {
  const { t } = useTranslation();
  const formatMark = useFormatMark();
  const query = useMyResults();

  const header = <PageHeader title={t("learning.results.title")} description={t("learning.results.hint")} />;
  if (query.isPending) return <Spinner className="mx-auto my-10 size-6" />;
  if (query.isError) {
    return (
      <>
        {header}
        <QueryError error={query.error} onRetry={() => void query.refetch()} />
      </>
    );
  }
  const { results, courses } = query.data;
  if (!results?.scale) {
    return (
      <>
        {header}
        <Card>
          <EmptyState icon={<Award className="size-8" />} title={t("learning.results.none")} />
        </Card>
      </>
    );
  }
  const decimals = results.scale.decimals ?? 2;
  const max = results.scale.max_mark;
  const terms = results.terms.filter((row) => row.term !== null);
  const markOf = (course: (typeof courses)[number], term: number | null) =>
    course.marks.find((m) => m.term === term)?.mark ?? null;

  return (
    <>
      {header}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {results.terms.map((row) => (
          <Card key={row.term ?? "year"} className="gap-2 py-4">
            <CardContent className="px-4">
              <p className="text-muted-foreground text-sm">{row.term === null ? t("grades.cards.year") : row.term_name}</p>
              <p className="mt-1">
                <span className="text-3xl font-semibold tabular-nums">{formatMark(row.average, decimals)}</span>
                {row.average !== null && <span className="text-muted-foreground">{max !== undefined && outOf(max)}</span>}
              </p>
              <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs">
                {row.average === null
                  ? t("learning.results.notYet")
                  : row.rank !== null && t("grades.studentTab.rankOf", { rank: row.rank, of: row.ranked })}
                {row.mention && <Badge variant="secondary">{row.mention}</Badge>}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="gap-0 overflow-hidden py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("learning.results.subject")}</TableHead>
              <TableHead className="hidden text-right sm:table-cell">{t("learning.coursePage.coefficient")}</TableHead>
              {terms.map((row) => (
                <TableHead key={row.term} className="text-right">
                  {row.term_name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.map((course) => (
              <TableRow key={course.id}>
                <TableCell>
                  <Link to={`/courses/${course.id}?tab=grades`} className="font-medium hover:underline">
                    {course.subject_name}
                  </Link>
                  <span className="text-muted-foreground block text-xs">{course.teacher_name}</span>
                </TableCell>
                <TableCell className="text-muted-foreground hidden text-right tabular-nums sm:table-cell">
                  {plainScore(course.coefficient)}
                </TableCell>
                {terms.map((row) => (
                  <TableCell key={row.term} className="text-right tabular-nums">
                    {formatMark(markOf(course, row.term), decimals)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
