import { CircleCheck, Lock, Pin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { PersonAvatar } from "@/components/display";
import { useTimeAgo } from "@/features/notifications/useTimeAgo";
import type { Topic } from "@/lib/api/types";

/** Questions, the pinned ones first: who asked, where, and whether it has been answered. */
export function TopicList({ items, showCourse = true }: { items: Topic[]; showCourse?: boolean }) {
  const { t } = useTranslation();
  const ago = useTimeAgo();
  return (
    <ul className="divide-y">
      {items.map((topic) => {
        const where = topic.subject_name ? `${topic.subject_name} · ${topic.class_name}` : t("learning.forumPage.school");
        const author = topic.author.name || t("people.former");
        return (
          <li key={topic.id} className="hover:bg-muted/50 relative flex items-start gap-3 px-4 py-3 transition-colors">
            <PersonAvatar name={author} className="size-8" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5">
                {topic.pinned && (
                  <Pin className="text-primary size-3.5 shrink-0" aria-label={t("learning.forumPage.pinned")} />
                )}
                {topic.closed && (
                  <Lock className="text-muted-foreground size-3.5 shrink-0" aria-label={t("learning.forumPage.closed")} />
                )}
                <Link
                  to={`/forum/${topic.id}`}
                  className="focus-visible:after:ring-ring truncate font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2"
                >
                  {topic.title}
                </Link>
              </p>
              <p className="text-muted-foreground truncate text-xs">
                {[author, showCourse && where, ago(topic.last_activity_at)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <div className="shrink-0 text-right text-xs">
              {topic.answered ? (
                <span className="text-success flex items-center gap-1 font-medium">
                  <CircleCheck className="size-3.5" aria-hidden /> {t("learning.forumPage.answered")}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  {t("learning.forumPage.replies", { count: topic.replies_count })}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
