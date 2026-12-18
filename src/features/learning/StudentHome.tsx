import { Award, BookOpenText, ClipboardPen, Mail, MessagesSquare, PartyPopper, Pin, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { EmptyState, PageHeader, QueryError, Spinner } from "@/components/common";
import { ToneIcon } from "@/components/tone";
import type { Tone } from "@/lib/tones";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnnouncements } from "@/features/administration/api";
import { useUnreadMail } from "@/features/messages/api";
import { useAuth } from "@/lib/auth/context";
import { useFormatDate } from "@/lib/dates";

import { useCourses, useHomeworkList, useTopics } from "./api";
import { CourseCard } from "./CourseCard";
import { weekAhead } from "./dates";
import { HomeworkList } from "./HomeworkList";
import { MonthCalendar } from "./MonthCalendar";

/** A space of the platform with the one figure that matters in it. */
function SpaceCard({ to, icon, tone, title, figure, caption }: {
  to: string;
  icon: LucideIcon;
  tone: Tone;
  title: string;
  figure?: number;
  caption: string;
}) {
  return (
    <Link
      to={to}
      className="bg-card hover:border-primary/40 focus-visible:ring-ring flex items-center gap-3 rounded-xl border p-3 shadow-sm transition-colors outline-none focus-visible:ring-2 sm:p-4"
    >
      <ToneIcon icon={icon} tone={tone} className="size-10 [&_svg]:size-5" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-snug font-semibold">{title}</span>
        <span className="text-muted-foreground block text-xs">{caption}</span>
      </span>
      {figure !== undefined && figure > 0 && <span className="text-xl font-semibold tabular-nums">{figure}</span>}
    </Link>
  );
}

/** What is due within the week, with anything still missing from the week before. Finished work drops out. */
function WeekReminder() {
  const { t } = useTranslation();
  const [{ since, until }] = useState(() => weekAhead());
  const homework = useHomeworkList({ due_from: since, due_to: until, page_size: 100 });
  const items = (homework.data?.results ?? []).filter((h) => h.status !== "done");
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 className="font-semibold">{t("learning.home.week")}</h2>
        <Link to="/homework" className="text-primary text-sm font-medium hover:underline">
          {t("learning.home.allHomework")}
        </Link>
      </div>
      {homework.isError ? (
        <div className="p-4">
          <QueryError error={homework.error} onRetry={() => void homework.refetch()} />
        </div>
      ) : homework.isPending ? (
        <Spinner className="mx-auto my-8 size-6" />
      ) : items.length === 0 ? (
        <EmptyState icon={<PartyPopper className="size-7" />} title={t("learning.home.nothingDue")} />
      ) : (
        <HomeworkList items={items} />
      )}
    </Card>
  );
}

function News() {
  const { t } = useTranslation();
  const formatDate = useFormatDate();
  const news = useAnnouncements({ page_size: 4 }).data?.results ?? [];
  if (news.length === 0) return null;
  return (
    <Card className="gap-3 py-5">
      <CardHeader className="px-5">
        <CardTitle className="text-base">{t("learning.home.news")}</CardTitle>
      </CardHeader>
      <CardContent className="px-5">
        <ul className="grid gap-4">
          {news.map((item) => (
            <li key={item.id}>
              <p className="flex items-center gap-1.5 text-sm font-medium">
                {item.pinned && (
                  <Pin className="text-primary size-3.5 shrink-0" aria-label={t("administration.announcements.pinned")} />
                )}
                {item.title}
              </p>
              <p className="text-muted-foreground text-xs">{formatDate(item.publish_at?.slice(0, 10))}</p>
              <p className="mt-1 text-sm whitespace-pre-line">{item.body}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/** The student's dashboard: what is due this week, their courses, the calendar and the school's news. */
export function StudentHome() {
  const { t } = useTranslation();
  const { user, membership } = useAuth();
  const courses = useCourses();
  const [{ since, until }] = useState(() => weekAhead());
  const week = useHomeworkList({ due_from: since, due_to: until, page_size: 100 });
  const open = useTopics({ show: "unanswered", page_size: 1 }).data?.count ?? 0;
  const mail = useUnreadMail().data?.unread ?? 0;
  const todo = (week.data?.results ?? []).filter((h) => h.status !== "done").length;
  if (!user || !membership) return null;
  const className = courses.data?.[0]?.class_name;

  return (
    <>
      <PageHeader
        title={t("dashboard.greeting", { name: user.first_name || user.full_name })}
        description={[className, membership.school.name].filter(Boolean).join(" · ")}
      />
      <nav aria-label={t("learning.home.spaces")} className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SpaceCard
          to="/homework"
          icon={ClipboardPen}
          tone="green"
          title={t("learning.homework")}
          figure={todo}
          caption={t("learning.home.todo", { count: todo })}
        />
        <SpaceCard
          to="/forum"
          icon={MessagesSquare}
          tone="navy"
          title={t("learning.forum")}
          figure={open}
          caption={t("learning.home.openQuestions", { count: open })}
        />
        <SpaceCard
          to="/messages"
          icon={Mail}
          tone="red"
          title={t("messages.title")}
          figure={mail}
          caption={t("learning.home.unreadMail", { count: mail })}
        />
        <SpaceCard to="/my-results" icon={Award} tone="gold" title={t("learning.results.title")} caption={t("learning.home.results")} />
      </nav>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-6">
          <WeekReminder />
          <section aria-labelledby="my-courses">
            <h2 id="my-courses" className="mb-3 font-semibold">
              {t("learning.home.courses")}
            </h2>
            {courses.isError ? (
              <QueryError error={courses.error} onRetry={() => void courses.refetch()} />
            ) : courses.isPending ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-44 rounded-xl" />
                ))}
              </div>
            ) : courses.data.length === 0 ? (
              <Card>
                <EmptyState icon={<BookOpenText className="size-8" />} title={t("learning.coursesPage.none")}>
                  {t("learning.coursesPage.noneStudent")}
                </EmptyState>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {courses.data.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            )}
          </section>
        </div>
        <div className="grid min-w-0 gap-6">
          <Card className="py-4">
            <CardContent className="px-4">
              <MonthCalendar />
            </CardContent>
          </Card>
          <News />
        </div>
      </div>
    </>
  );
}
