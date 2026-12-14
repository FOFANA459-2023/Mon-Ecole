import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";

import { Field } from "@/components/common";
import { OptionSelect } from "@/components/pickers";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Course, TopicDetail } from "@/lib/api/types";
import { useIsStudent } from "@/lib/auth/context";
import { errorMessage } from "@/lib/forms";

import { useRefreshLearning } from "./api";

const SCHOOL = "school";

/** Ask a question (or correct one's own). The course is fixed when asked from its page. */
export function TopicDialog({
  topic,
  courses = [],
  courseId,
  onClose,
}: {
  topic?: TopicDetail;
  courses?: Pick<Course, "id" | "subject_name" | "class_name">[];
  courseId?: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const student = useIsStudent();
  const navigate = useNavigate();
  const refresh = useRefreshLearning();
  const [where, setWhere] = useState<string | null>(courseId ? String(courseId) : courses.length ? null : SCHOOL);
  const [title, setTitle] = useState(topic?.title ?? "");
  const [body, setBody] = useState(topic?.body ?? "");
  const [busy, setBusy] = useState(false);
  const choosing = !topic && courseId === undefined;
  const ready = title.trim() && body.trim() && (!choosing || where);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const text = { title: title.trim(), body: body.trim() };
    try {
      if (topic) {
        await api.patch(`/forum/${topic.id}/`, text);
        await refresh();
        onClose();
        return;
      }
      const created = await api.post<TopicDetail>("/forum/", {
        ...text,
        class_subject: where === SCHOOL || where === null ? null : Number(where),
      });
      await refresh();
      onClose();
      void navigate(`/forum/${created.id}`);
    } catch (error) {
      toast.error(errorMessage(error, t));
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{topic ? t("learning.topicForm.edit") : t("learning.topicForm.new")}</DialogTitle>
          <DialogDescription>{t("learning.topicForm.hint")}</DialogDescription>
        </DialogHeader>
        <form id="topic-form" onSubmit={(event) => void submit(event)} className="grid gap-4">
          {choosing && (
            <Field
              label={t("learning.topicForm.where")}
              htmlFor="topic-where"
              hint={where === SCHOOL ? t("learning.topicForm.schoolHint") : undefined}
            >
              <OptionSelect
                id="topic-where"
                value={where}
                onChange={setWhere}
                placeholder={t("learning.chooseCourse")}
                options={[
                  ...courses.map((c) => ({
                    value: String(c.id),
                    label: student ? c.subject_name : `${c.subject_name} · ${c.class_name}`,
                  })),
                  { value: SCHOOL, label: t("learning.forumPage.school") },
                ]}
              />
            </Field>
          )}
          <Field label={t("learning.topicForm.title")} htmlFor="topic-title">
            <Input id="topic-title" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} required />
          </Field>
          <Field label={t("learning.topicForm.body")} htmlFor="topic-body">
            <Textarea
              id="topic-body"
              rows={6}
              maxLength={5000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
            />
          </Field>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="topic-form" disabled={busy || !ready}>
            {busy ? t("common.saving") : topic ? t("common.save") : t("learning.topicForm.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
