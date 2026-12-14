import { ArrowLeft, Award, ClipboardPen, Mail, MessagesSquare, Plus, SquarePen } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";

import { EmptyState, QueryError, Spinner } from "@/components/common";
import { DetailGrid } from "@/components/display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { outOf, plainScore, useFormatMark } from "@/features/grades/api";
import type { CourseDetail } from "@/lib/api/types";
import { useAuth, useIsStudent } from "@/lib/auth/context";
import { useUrlState } from "@/lib/useUrlState";

import { useCourse, useHomeworkList, useTopics } from "./api";
import { useDueDate } from "./dates";
import { HomeworkDialog } from "./HomeworkDialog";
import { HomeworkList } from "./HomeworkList";
import { TopicDialog } from "./TopicDialog";
import { TopicList } from "./TopicList";

const TABS = ["homework", "exams", "grades", "forum"] as const;
const DEFAULTS = { tab: "homework" };

function HomeworkTab({ course }: { course: CourseDetail }) {
  const { t } = useTranslation();
  const homework = useHomeworkList({ course: course.id, ordering: "-due_at", page_size: 100 });
  const [adding, setAdding] = useState(false);
  return (
    <Card className="gap-0 overflow-hidden py-0">
      {course.can_manage && (
        <div className="flex justify-end border-b px-4 py-3">
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus /> {t("learning.homeworkForm.new")}
          </Button>
        </div>
      )}
      {homework.isError ? (
        <div className="p-4">
          <QueryError error={homework.error} onRetry={() => void homework.refetch()} />
        </div>
      ) : homework.isPending ? (
        <Spinner className="mx-auto my-8 size-6" />
      ) : homework.data.results.length === 0 ? (
        <EmptyState icon={<ClipboardPen className="size-8" />} title={t("learning.coursePage.noHomework")} />
      ) : (
        <HomeworkList items={homework.data.results} showCourse={false} />
      )}
      {adding && <HomeworkDialog courses={[course]} onClose={() => setAdding(false)} />}
    </Card>
  );
}

type Assessment = CourseDetail["assessments"][number];

/** Tests and exams of the year. No mark here: the student's are under "Grades". */
function ExamsTab({ course }: { course: CourseDetail }) {
  const { t } = useTranslation();
  const { can } = useAuth();
  const student = useIsStudent();
  const due = useDueDate();
  return (
    <Card className="gap-0 overflow-hidden py-0">
      {course.assessments.length === 0 ? (
        <EmptyState title={t("learning.coursePage.noExam")} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("learning.exam")}</TableHead>
              <TableHead>{t("common.date")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("grades.term")}</TableHead>
              {!student && <TableHead className="text-right">{t("common.status")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {course.assessments.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  {a.gradebook && can("grades.view") ? (
                    <Link to={`/assessments/${a.gradebook}`} className="font-medium hover:underline">
                      {a.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{a.name}</span>
                  )}
                  <span className="text-muted-foreground block text-xs">{a.category}</span>
                </TableCell>
                <TableCell className="whitespace-nowrap">{a.date ? due.day(a.date) : "—"}</TableCell>
                <TableCell className="text-muted-foreground hidden sm:table-cell">{a.term_name}</TableCell>
                {!student && (
                  <TableCell className="text-right">
                    <Badge variant={a.published ? "secondary" : "outline"}>
                      {t(a.published ? "learning.coursePage.published" : "learning.coursePage.notPublished")}
                    </Badge>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

/** Every mark the student has in this course, in one place: each term's, then test by test. */
function GradesTab({ course }: { course: CourseDetail }) {
  const { t } = useTranslation();
  const due = useDueDate();
  const formatMark = useFormatMark();

  const mark = (a: Assessment) => {
    if (a.excused) return t("learning.coursePage.excused");
    if (a.score === null) {
      return (
        <span className="text-muted-foreground text-sm">
          {t(a.published ? "learning.coursePage.noScore" : "learning.coursePage.awaiting")}
        </span>
      );
    }
    return (
      <span className="tabular-nums">
        <span className="font-semibold">{plainScore(a.score)}</span>
        <span className="text-muted-foreground">{outOf(a.max_score)}</span>
      </span>
    );
  };

  if (course.marks.length === 0 && course.assessments.length === 0) {
    return (
      <Card>
        <EmptyState icon={<Award className="size-8" />} title={t("learning.noMark")} />
      </Card>
    );
  }
  return (
    <div className="grid gap-4">
      {course.marks.length > 0 && (
        <Card>
          <CardContent>
            <DetailGrid
              items={course.marks.map((m) => ({
                label: m.term_name,
                value: m.mark !== null && (
                  <span className="text-xl font-semibold tabular-nums">
                    {formatMark(m.mark)}
                    {course.mark_out_of && (
                      <span className="text-muted-foreground text-sm font-normal">{outOf(course.mark_out_of)}</span>
                    )}
                  </span>
                ),
              }))}
            />
          </CardContent>
        </Card>
      )}
      {course.assessments.length > 0 && (
        <Card className="gap-0 overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("learning.exam")}</TableHead>
                <TableHead className="hidden sm:table-cell">{t("common.date")}</TableHead>
                <TableHead className="text-right">{t("learning.coursePage.myMark")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {course.assessments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="whitespace-normal">
                    <span className="font-medium">{a.name}</span>
                    <span className="text-muted-foreground block text-xs">
                      {a.category} · {a.term_name}
                    </span>
                    {a.comment && <span className="text-muted-foreground block text-xs">{a.comment}</span>}
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap sm:table-cell">{a.date ? due.day(a.date) : "—"}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">{mark(a)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}

function ForumTab({ course }: { course: CourseDetail }) {
  const { t } = useTranslation();
  const topics = useTopics({ course: course.id, page_size: 100 });
  const [asking, setAsking] = useState(false);
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <p className="text-muted-foreground text-sm">{t("learning.coursePage.forumHint")}</p>
        <Button size="sm" onClick={() => setAsking(true)}>
          <Plus /> {t("learning.topicForm.new")}
        </Button>
      </div>
      {topics.isError ? (
        <div className="p-4">
          <QueryError error={topics.error} onRetry={() => void topics.refetch()} />
        </div>
      ) : topics.isPending ? (
        <Spinner className="mx-auto my-8 size-6" />
      ) : topics.data.results.length === 0 ? (
        <EmptyState icon={<MessagesSquare className="size-8" />} title={t("learning.forumPage.none")} />
      ) : (
        <TopicList items={topics.data.results} showCourse={false} />
      )}
      {asking && <TopicDialog courseId={course.id} onClose={() => setAsking(false)} />}
    </Card>
  );
}

/** One course: its teacher, what comes next, then homework, exams, the student's grades and the forum. */
export function CoursePage() {
  const { t } = useTranslation();
  const { courseId } = useParams();
  const { user, can } = useAuth();
  const student = useIsStudent();
  const due = useDueDate();
  const [state, setState] = useUrlState(DEFAULTS);
  const query = useCourse(Number(courseId));

  if (query.isPending) return <Spinner className="mx-auto my-10 size-6" />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} />;
  const course = query.data;
  const tab = TABS.find((name) => name === state.tab && (student || name !== "grades")) ?? "homework";
  const canWrite = course.teacher_user !== null && course.teacher_user !== user?.id && can("messages.send");

  return (
    <>
      <Link to="/courses" className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1 text-sm">
        <ArrowLeft className="size-4" /> {t("learning.courses")}
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{course.subject_name}</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {course.class_name} · {course.teacher_name || t("learning.noTeacher")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canWrite && (
            <Button variant="outline" asChild>
              <Link to={`/messages?compose=${course.teacher_user}`}>
                <Mail /> {t("learning.coursePage.write")}
              </Link>
            </Button>
          )}
          {course.can_manage && can("grades.enter") && (
            <Button variant="outline" asChild>
              <Link to="/assessments">
                <SquarePen /> {t("dashboard.quick.marks")}
              </Link>
            </Button>
          )}
        </div>
      </div>

      <Card className="mb-6">
        <CardContent>
          <DetailGrid
            className={student ? "sm:grid-cols-3 lg:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-4"}
            items={[
              ...(student ? [] : [{ label: t("classes.students"), value: String(course.students) }]),
              { label: t("learning.coursePage.coefficient"), value: plainScore(course.coefficient) },
              {
                label: t("learning.coursePage.nextHomework"),
                value: course.next_homework && (
                  <Link to={`/courses/${course.id}/homework/${course.next_homework.id}`} className="hover:underline">
                    {due.day(course.next_homework.due_at)} · {course.next_homework.title}
                  </Link>
                ),
              },
              {
                label: t("learning.coursePage.nextExam"),
                value: course.next_exam && `${due.day(course.next_exam.date)} · ${course.next_exam.name}`,
              },
            ]}
          />
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(value) => setState({ tab: value })}>
        <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
          <TabsTrigger value="homework">{t("learning.homework")}</TabsTrigger>
          <TabsTrigger value="exams">{t("learning.exams")}</TabsTrigger>
          {student && <TabsTrigger value="grades">{t("learning.grades")}</TabsTrigger>}
          <TabsTrigger value="forum">
            {t("learning.forum")}
            {course.unanswered > 0 && <span className="text-muted-foreground tabular-nums">({course.unanswered})</span>}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="homework">
          <HomeworkTab course={course} />
        </TabsContent>
        <TabsContent value="exams">
          <ExamsTab course={course} />
        </TabsContent>
        {student && (
          <TabsContent value="grades">
            <GradesTab course={course} />
          </TabsContent>
        )}
        <TabsContent value="forum">
          <ForumTab course={course} />
        </TabsContent>
      </Tabs>
    </>
  );
}
