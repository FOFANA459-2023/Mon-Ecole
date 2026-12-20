import { Pin } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useFormatDate } from "@/lib/dates";

import { useAnnouncements } from "./api";

/** The last announcements meant for the signed-in person; nothing at all when there are none. */
export function SchoolNews() {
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
