import { Plus } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth/context";

import { useCourses, useHomeworkList, useTopics } from "./api";
import { CourseCard } from "./CourseCard";
import { addDays, weekAhead } from "./dates";
import { HomeworkDialog } from "./HomeworkDialog";
import { HomeworkList } from "./HomeworkList";
import { TopicList } from "./TopicList";

/** On a teacher's dashboard: the courses they teach, the homework due this week and the questions waiting.
 * Nothing is shown to people who teach nothing (the Director has the menu for that). */
export function TeachingPanel() {
  const { t } = useTranslation();
  const { user, can } = useAuth();
  const enabled = can("learning.manage");
  const courses = useCourses(enabled);
  const mine = (courses.data ?? []).filter((c) => c.teacher_user !== null && c.teacher_user === user?.id);
  const ids = new Set(mine.map((c) => c.id));
  const [range] = useState(() => ({ from: addDays(new Date(), 0).toISOString(), to: weekAhead().until }));
  const teaches = mine.length > 0;
  const homework = useHomeworkList({ due_from: range.from, due_to: range.to, page_size: 100 }, teaches);
  const topics = useTopics({ scope: "courses", show: "unanswered", page_size: 50 }, teaches);
  const [adding, setAdding] = useState(false);
  if (!teaches) return null;

  const due = (homework.data?.results ?? []).filter((h) => ids.has(h.class_subject));
  const waiting = (topics.data?.results ?? []).filter(
    (q) => q.replies_count === 0 && q.class_subject != null && ids.has(q.class_subject),
  );

  return (
    <section aria-labelledby="my-teaching" className="mb-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="my-teaching" className="font-semibold">
          {t("learning.home.courses")}
        </h2>
        <Button size="sm" onClick={() => setAdding(true)}>
          <Plus /> {t("learning.homeworkForm.new")}
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {mine.slice(0, 6).map((course) => (
          <CourseCard key={course.id} course={course} />
        ))}
      </div>
      {mine.length > 6 && (
        <p className="mt-2 text-right text-sm">
          <Link to="/courses" className="text-primary font-medium hover:underline">
            {t("learning.home.allCourses", { count: mine.length })}
          </Link>
        </p>
      )}
      {(due.length > 0 || waiting.length > 0) && (
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          {due.length > 0 && (
            <Card className="gap-0 overflow-hidden py-0">
              <h3 className="border-b px-4 py-3 text-sm font-semibold">{t("learning.home.week")}</h3>
              <HomeworkList items={due.slice(0, 6)} />
            </Card>
          )}
          {waiting.length > 0 && (
            <Card className="gap-0 overflow-hidden py-0">
              <h3 className="border-b px-4 py-3 text-sm font-semibold">{t("learning.home.waiting")}</h3>
              <TopicList items={waiting.slice(0, 6)} />
            </Card>
          )}
        </div>
      )}
      {adding && <HomeworkDialog courses={mine} onClose={() => setAdding(false)} />}
    </section>
  );
}
