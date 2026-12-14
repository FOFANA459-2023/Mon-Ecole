import { ArrowLeft, Check, MessageSquareText, Pencil, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Field, QueryError, Spinner } from "@/components/common";
import { AttachmentButton, FileField } from "@/components/FileField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Homework, SubmissionRow } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";

import { useHomework, useRefreshLearning, useSubmissions } from "./api";
import { useDueDate } from "./dates";
import { HomeworkDialog } from "./HomeworkDialog";
import { HomeworkState } from "./HomeworkList";

/** The student's side: hand in a text or a file, or tick it as done when it is given in class. */
function MyWork({ homework }: { homework: Homework }) {
  const { t } = useTranslation();
  const refresh = useRefreshLearning();
  const due = useDueDate();
  const mine = homework.submission;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(mine?.text ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (request: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await request();
      await refresh();
      setEditing(false);
      setFile(null);
      toast.success(message);
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };
  const submit = () => {
    const body = new FormData();
    body.set("text", text.trim());
    if (file) body.set("file", file);
    return run(() => api.post(`/homework/${homework.id}/submit/`, body), t("learning.work.sent"));
  };
  const withdraw = () => run(() => api.delete(`/homework/${homework.id}/submit/`), t("learning.work.withdrawn"));

  if (mine && !editing) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Check className="text-success size-5" aria-hidden />
            {homework.online ? t("learning.work.handedIn") : t("learning.work.ticked")}
          </CardTitle>
          <p className="text-muted-foreground text-sm">
            {due.full(mine.submitted_at ?? "")}
            {mine.late && ` · ${t("learning.work.late")}`}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4">
          {mine.text && <p className="text-sm whitespace-pre-line">{mine.text}</p>}
          {mine.attachment_name && <AttachmentButton path={`/submissions/${mine.id}/file/`} name={mine.attachment_name} />}
          {mine.reviewed_at ? (
            <div className="bg-accent/60 rounded-lg border p-3">
              <p className="text-sm font-medium">{t("learning.work.comment", { teacher: homework.teacher_name })}</p>
              <p className="mt-1 text-sm whitespace-pre-line">{mine.feedback || t("learning.work.seen")}</p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {homework.online && (
                <Button variant="outline" size="sm" onClick={() => setEditing(true)} disabled={busy}>
                  <Pencil /> {t("learning.work.change")}
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => void withdraw()} disabled={busy}>
                <Undo2 /> {homework.online ? t("learning.work.withdraw") : t("learning.work.untick")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  }

  if (!homework.online) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("learning.work.inClass")}</CardTitle>
          <p className="text-muted-foreground text-sm">{t("learning.work.inClassHint")}</p>
        </CardHeader>
        <CardContent>
          <Button onClick={() => void submit()} disabled={busy}>
            <Check /> {t("learning.work.tick")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("learning.work.title")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Field label={t("learning.work.text")} htmlFor="work-text">
            <Textarea id="work-text" className="min-h-36" maxLength={10000} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <FileField id="work-file" file={file} onChange={setFile} />
          {mine?.attachment_name && !file && (
            <p className="text-muted-foreground text-xs">{t("learning.work.keepsFile", { name: mine.attachment_name })}</p>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || (!text.trim() && !file && !mine?.attachment_name)}>
              {busy ? t("common.saving") : t("learning.work.submit")}
            </Button>
            {mine && (
              <Button type="button" variant="outline" onClick={() => setEditing(false)} disabled={busy}>
                {t("common.cancel")}
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/** One student's work, as the teacher reads it. */
function SubmissionItem({ row }: { row: SubmissionRow }) {
  const { t } = useTranslation();
  const refresh = useRefreshLearning();
  const due = useDueDate();
  const work = row.submission;
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(work?.feedback ?? "");
  const [busy, setBusy] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!work) return;
    setBusy(true);
    try {
      await api.post(`/submissions/${work.id}/review/`, { feedback: feedback.trim() });
      await refresh();
      setOpen(false);
      toast.success(t("learning.review.saved"));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="min-w-0 flex-1 font-medium">{row.student_name}</span>
        {work ? (
          <>
            <span className="text-muted-foreground text-xs">{due.full(work.submitted_at ?? "")}</span>
            {work.late && (
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-transparent">
                {t("learning.work.late")}
              </Badge>
            )}
            {work.reviewed_at && (
              <Badge variant="outline" className="bg-success/15 text-success border-transparent">
                {t("learning.review.done")}
              </Badge>
            )}
          </>
        ) : (
          <span className="text-muted-foreground text-sm">{t("learning.review.nothing")}</span>
        )}
      </div>
      {work && (
        <div className="mt-2 grid gap-2">
          {work.text && <p className="text-sm whitespace-pre-line">{work.text}</p>}
          <div className="flex flex-wrap gap-2">
            {work.attachment_name && <AttachmentButton path={`/submissions/${work.id}/file/`} name={work.attachment_name} />}
            {!open && (
              <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
                <MessageSquareText /> {t(work.reviewed_at ? "learning.review.edit" : "learning.review.add")}
              </Button>
            )}
          </div>
          {!open && work.feedback && <p className="text-muted-foreground border-l-2 pl-3 text-sm whitespace-pre-line">{work.feedback}</p>}
          {open && (
            <form onSubmit={(event) => void save(event)} className="grid gap-2">
              <Textarea
                rows={3}
                maxLength={2000}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                aria-label={t("learning.review.label", { name: row.student_name })}
                placeholder={t("learning.review.placeholder")}
              />
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={busy}>
                  {busy ? t("common.saving") : t("learning.review.save")}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)} disabled={busy}>
                  {t("common.cancel")}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

function Submissions({ homework }: { homework: Homework }) {
  const { t } = useTranslation();
  const rows = useSubmissions(homework.id, homework.can_manage);
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b px-4 py-3">
        <h2 className="font-semibold">{t("learning.review.title")}</h2>
        <HomeworkState homework={homework} />
      </div>
      {rows.isError ? (
        <div className="p-4">
          <QueryError error={rows.error} onRetry={() => void rows.refetch()} />
        </div>
      ) : rows.isPending ? (
        <Spinner className="mx-auto my-8 size-6" />
      ) : rows.data.length === 0 ? (
        <p className="text-muted-foreground px-4 py-6 text-sm">{t("learning.review.noStudents")}</p>
      ) : (
        <ul className="divide-y">
          {rows.data.map((row) => (
            <SubmissionItem key={row.student} row={row} />
          ))}
        </ul>
      )}
    </Card>
  );
}

export function HomeworkDetailPage() {
  const { t } = useTranslation();
  const { courseId, id } = useParams();
  const navigate = useNavigate();
  const refresh = useRefreshLearning();
  const due = useDueDate();
  const query = useHomework(Number(id));
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (query.isPending) return <Spinner className="mx-auto my-10 size-6" />;
  if (query.isError) return <QueryError error={query.error} onRetry={() => void query.refetch()} />;
  const h = query.data;

  return (
    <>
      <Link
        to={`/courses/${courseId}`}
        className="text-muted-foreground hover:text-foreground mb-3 inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" /> {h.subject_name} · {h.class_name}
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{h.title}</h1>
          <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-sm">
            {t("learning.dueAt", { date: due.full(h.due_at) })}
            {h.teacher_name && ` · ${h.teacher_name}`}
            {h.status && <HomeworkState homework={h} />}
          </p>
        </div>
        {h.can_manage && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil /> {t("common.edit")}
            </Button>
            <Button variant="outline" size="icon" aria-label={t("common.delete")} onClick={() => setDeleting(true)}>
              <Trash2 />
            </Button>
          </div>
        )}
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("learning.homeworkForm.instructions")}</CardTitle>
          </CardHeader>
          <CardContent className="grid justify-items-start gap-4">
            <p className="text-sm whitespace-pre-line">{h.instructions || t("learning.noInstructions")}</p>
            {h.attachment_name && <AttachmentButton path={`/homework/${h.id}/file/`} name={h.attachment_name} />}
            <p className="text-muted-foreground text-xs">{t(h.online ? "learning.work.onlineNote" : "learning.work.inClassHint")}</p>
          </CardContent>
        </Card>
        {h.status !== null && <MyWork key={h.submission?.submitted_at ?? "none"} homework={h} />}
        {h.can_manage && <Submissions homework={h} />}
      </div>
      {editing && (
        <HomeworkDialog
          item={h}
          courses={[{ id: h.class_subject, subject_name: h.subject_name, class_name: h.class_name }]}
          onClose={() => setEditing(false)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          open
          destructive
          onOpenChange={setDeleting}
          title={t("learning.homeworkForm.deleteTitle")}
          description={t("learning.homeworkForm.deleteHint", { title: h.title })}
          confirmLabel={t("common.delete")}
          onConfirm={async () => {
            try {
              await api.delete(`/homework/${h.id}/`);
              await navigate(`/courses/${courseId}`, { replace: true });
              await refresh();
              toast.success(t("common.deleted"));
            } catch (error) {
              toast.error(errorMessage(error, t));
            }
          }}
        />
      )}
    </>
  );
}
