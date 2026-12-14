import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "@/components/common";
import { FileField } from "@/components/FileField";
import { OptionSelect } from "@/components/pickers";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { Course, Homework } from "@/lib/api/types";
import { applyApiErrors } from "@/lib/forms";

import { useRefreshLearning } from "./api";
import { addDays, toLocalInput } from "./dates";

type Props = {
  item?: Homework;
  /** The courses one may set homework in; with a single one there is nothing to choose. */
  courses: Pick<Course, "id" | "subject_name" | "class_name">[];
  onClose: () => void;
};

function inAWeek(): string {
  const day = addDays(new Date(), 7);
  day.setHours(8, 0, 0, 0);
  return toLocalInput(day);
}

export function HomeworkDialog({ item, courses, onClose }: Props) {
  const { t } = useTranslation();
  const refresh = useRefreshLearning();
  const [file, setFile] = useState<File | null>(null);
  const [removeFile, setRemoveFile] = useState(false);
  const schema = useMemo(
    () =>
      z.object({
        class_subject: z.string().min(1, t("validation.required")),
        title: z.string().trim().min(1, t("validation.required")).max(150),
        instructions: z.string().trim().max(10000),
        due_at: z.string().min(1, t("validation.required")),
        online: z.boolean(),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      class_subject: item ? String(item.class_subject) : courses.length === 1 ? String(courses[0].id) : "",
      title: item?.title ?? "",
      instructions: item?.instructions ?? "",
      due_at: item ? toLocalInput(item.due_at) : inAWeek(),
      online: item?.online ?? true,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const body = new FormData();
    body.set("class_subject", values.class_subject);
    body.set("title", values.title);
    body.set("instructions", values.instructions);
    // Left alone, a date already past stays as it was: the API refuses a *new* date in the past.
    if (!item || values.due_at !== toLocalInput(item.due_at)) body.set("due_at", new Date(values.due_at).toISOString());
    body.set("online", String(values.online));
    if (file) body.set("file", file);
    else if (removeFile) body.set("remove_file", "true");
    try {
      if (item) await api.patch(`/homework/${item.id}/`, body);
      else await api.post("/homework/", body);
      await refresh();
      toast.success(item ? t("common.saved") : t("learning.homeworkForm.sent"));
      onClose();
    } catch (error) {
      const message = applyApiErrors(error, form.setError, Object.keys(schema.shape), t);
      if (message) toast.error(message);
    }
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? t("learning.homeworkForm.edit") : t("learning.homeworkForm.new")}</DialogTitle>
          <DialogDescription>{t("learning.homeworkForm.hint")}</DialogDescription>
        </DialogHeader>
        <form id="homework-form" onSubmit={(event) => void onSubmit(event)} className="grid gap-4" noValidate>
          {!item && courses.length > 1 && (
            <Field label={t("learning.course")} htmlFor="hw-course" error={errors.class_subject?.message}>
              <Controller
                control={form.control}
                name="class_subject"
                render={({ field }) => (
                  <OptionSelect
                    id="hw-course"
                    value={field.value || null}
                    onChange={(v) => field.onChange(v ?? "")}
                    placeholder={t("learning.chooseCourse")}
                    options={courses.map((c) => ({ value: String(c.id), label: `${c.subject_name} · ${c.class_name}` }))}
                  />
                )}
              />
            </Field>
          )}
          <Field label={t("learning.homeworkForm.title")} htmlFor="hw-title" error={errors.title?.message}>
            <Input id="hw-title" maxLength={150} {...form.register("title")} />
          </Field>
          <Field label={t("learning.homeworkForm.instructions")} htmlFor="hw-text" error={errors.instructions?.message}>
            <Textarea id="hw-text" rows={5} maxLength={10000} {...form.register("instructions")} />
          </Field>
          <Field label={t("learning.homeworkForm.due")} htmlFor="hw-due" error={errors.due_at?.message}>
            <Input id="hw-due" type="datetime-local" className="sm:w-60" {...form.register("due_at")} />
          </Field>
          <div className="flex items-start gap-3">
            <Controller
              control={form.control}
              name="online"
              render={({ field }) => <Switch id="hw-online" checked={field.value} onCheckedChange={field.onChange} />}
            />
            <div className="grid gap-0.5">
              <Label htmlFor="hw-online">{t("learning.homeworkForm.online")}</Label>
              <p className="text-muted-foreground text-xs">{t("learning.homeworkForm.onlineHint")}</p>
            </div>
          </div>
          <div className="grid gap-2">
            <FileField id="hw-file" file={file} onChange={setFile} />
            {item?.attachment_name && !file && (
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={removeFile} onCheckedChange={(checked) => setRemoveFile(checked === true)} />
                {t("learning.homeworkForm.removeFile", { name: item.attachment_name })}
              </label>
            )}
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="homework-form" disabled={isSubmitting}>
            {isSubmitting ? t("common.saving") : item ? t("common.save") : t("learning.homeworkForm.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
