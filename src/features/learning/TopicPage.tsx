import { ArrowLeft, CircleCheck, Lock, LockOpen, MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { QueryError, Spinner } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/forms";
import { cn } from "@/lib/utils";

import { useRefreshLearning, useTopic } from "./api";
import { Author } from "./People";
import { TopicDialog } from "./TopicDialog";

/** One question and its replies. Whoever asked, or the teacher, marks the reply that answers it. */
export function TopicPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const topicId = Number(id);
  const navigate = useNavigate();
  const refresh = useRefreshLearning();
  const query = useTopic(topicId);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<"topic" | number | null>(null);

  if (query.isPending) return <Spinner className="mx-auto my-10 size-6" />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} />;
  const topic = query.data;
  const canDelete = topic.can_moderate || (topic.is_mine && topic.replies.length === 0);

  const run = async (request: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    try {
      await request();
      await refresh();
      return true;
    } catch (error) {
      toast.error(errorMessage(error, t));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => api.post(`/forum/${topicId}/reply/`, { body: reply.trim() }))) setReply("");
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to={topic.class_subject ? `/courses/${topic.class_subject}?tab=forum` : "/forum"}
        className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" />
        {topic.class_subject ? `${topic.subject_name} · ${topic.class_name}` : t("learning.forumPage.school")}
      </Link>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{topic.title}</h1>
          {(topic.pinned || topic.closed) && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {topic.pinned && (
                <Badge variant="secondary">
                  <Pin /> {t("learning.forumPage.pinned")}
                </Badge>
              )}
              {topic.closed && (
                <Badge variant="outline">
                  <Lock /> {t("learning.forumPage.closed")}
                </Badge>
              )}
            </div>
          )}
        </div>
        {(topic.is_mine || topic.can_moderate) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label={t("common.actions")} disabled={busy}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {topic.is_mine && (
                <DropdownMenuItem onSelect={() => setEditing(true)}>
                  <Pencil /> {t("common.edit")}
                </DropdownMenuItem>
              )}
              {topic.can_moderate && (
                <>
                  <DropdownMenuItem
                    onSelect={() => void run(() => api.patch(`/forum/${topicId}/`, { pinned: !topic.pinned }))}
                  >
                    {topic.pinned ? <PinOff /> : <Pin />} {t(topic.pinned ? "learning.topic.unpin" : "learning.topic.pin")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => void run(() => api.patch(`/forum/${topicId}/`, { closed: !topic.closed }))}
                  >
                    {topic.closed ? <LockOpen /> : <Lock />}{" "}
                    {t(topic.closed ? "learning.topic.reopen" : "learning.topic.close")}
                  </DropdownMenuItem>
                </>
              )}
              {canDelete && (
                <DropdownMenuItem variant="destructive" onSelect={() => setDeleting("topic")}>
                  <Trash2 /> {t("common.delete")}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <Card>
        <CardContent className="grid gap-3">
          <Author person={topic.author} at={topic.created_at} />
          <p className="text-sm leading-relaxed break-words whitespace-pre-line">{topic.body}</p>
        </CardContent>
      </Card>

      <h2 className="mt-6 mb-3 text-sm font-semibold">{t("learning.forumPage.replies", { count: topic.replies.length })}</h2>
      <ul className="grid gap-3">
        {topic.replies.map((r) => (
          <li key={r.id}>
            <Card className={cn("gap-0 py-4", r.is_answer && "border-success/50")}>
              <CardContent className="grid gap-3 px-4">
                <Author person={r.author} at={r.created_at}>
                  {r.is_answer && (
                    <Badge variant="outline" className="bg-success/15 text-success border-transparent">
                      <CircleCheck /> {t("learning.topic.theAnswer")}
                    </Badge>
                  )}
                  {r.can_delete && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground size-8"
                      disabled={busy}
                      aria-label={t("learning.topic.deleteReply")}
                      onClick={() => setDeleting(r.id)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </Author>
                <p className="text-sm leading-relaxed break-words whitespace-pre-line">{r.body}</p>
                {(topic.is_mine || topic.can_moderate) && !r.is_answer && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground justify-self-start"
                    disabled={busy}
                    onClick={() => void run(() => api.post(`/forum/${topicId}/answer/${r.id}/`))}
                  >
                    <CircleCheck /> {t("learning.topic.markAnswer")}
                  </Button>
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>

      {topic.closed ? (
        <p className="text-muted-foreground mt-6 rounded-lg border border-dashed p-4 text-center text-sm">
          {t("learning.topic.closedNote")}
        </p>
      ) : (
        <form onSubmit={(event) => void send(event)} className="mt-6 grid gap-2">
          <Textarea
            rows={4}
            maxLength={5000}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            aria-label={t("learning.topic.yourReply")}
            placeholder={t("learning.topic.yourReply")}
            className="bg-card"
          />
          <Button type="submit" disabled={busy || !reply.trim()} className="justify-self-end">
            {t("learning.topic.reply")}
          </Button>
        </form>
      )}

      {editing && <TopicDialog topic={topic} onClose={() => setEditing(false)} />}
      {deleting !== null && (
        <ConfirmDialog
          open
          destructive
          onOpenChange={(open) => !open && setDeleting(null)}
          title={t(deleting === "topic" ? "learning.topic.deleteTitle" : "learning.topic.deleteReplyTitle")}
          description={t(deleting === "topic" ? "learning.topic.deleteHint" : "learning.topic.deleteReplyHint")}
          confirmLabel={t("common.delete")}
          onConfirm={async () => {
            if (deleting !== "topic") {
              await run(() => api.delete(`/forum/${topicId}/replies/${deleting}/`));
              return;
            }
            try {
              await api.delete(`/forum/${topicId}/`);
              await navigate("/forum", { replace: true });
              await refresh();
              toast.success(t("common.deleted"));
            } catch (error) {
              toast.error(errorMessage(error, t));
            }
          }}
        />
      )}
    </div>
  );
}
