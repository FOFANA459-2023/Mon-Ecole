import { useQueryClient } from "@tanstack/react-query";
import { Check, Search, Send, Users, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Field, Spinner } from "@/components/common";
import { PersonAvatar } from "@/components/display";
import { FileField } from "@/components/FileField";
import { OptionSelect } from "@/components/pickers";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, api } from "@/lib/api/client";
import type { MessageDetail, Person } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { cn } from "@/lib/utils";

import { MAIL_KEY, useAudienceLabel, useAudiences, usePeople, type Recipient } from "./api";

const sameAs = (a: Recipient) => (b: Recipient) => a.kind === b.kind && a.id === b.id;

/** Who the message goes to: whole groups in one click, then people found by name. */
function RecipientPicker({ value, onChange }: { value: Recipient[]; onChange: (value: Recipient[]) => void }) {
  const { t } = useTranslation();
  const label = useAudienceLabel();
  const audiences = useAudiences();
  const [search, setSearch] = useState("");
  const query = useDebouncedValue(search.trim(), 250);
  const people = usePeople({ q: query }, query.length >= 2);

  const groups = (audiences.data ?? []).map((a) => ({ kind: a.kind, id: a.id ?? null, label: a.label, count: a.count }));
  const classes = groups.filter((g) => g.kind === "class");
  // A student has one class: a button like the others. Staff pick among the school's.
  const buttons = classes.length > 1 ? groups.filter((g) => g.kind !== "class") : groups;
  const has = (r: Recipient) => value.some(sameAs(r));
  const toggle = ({ kind, id, label: name }: Recipient) => {
    const item = { kind, id, label: name };
    onChange(has(item) ? value.filter((r) => !sameAs(item)(r)) : [...value, item]);
  };
  const person = (p: Person): Recipient => ({ kind: "user", id: p.id, label: p.name });

  return (
    <div className="grid gap-3">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("messages.to")}>
          {value.map((r) => (
            <li
              key={`${r.kind}-${r.id}`}
              className="bg-secondary text-secondary-foreground flex max-w-full items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm"
            >
              <span className="truncate">{label(r)}</span>
              <button
                type="button"
                className="hover:bg-background/60 focus-visible:ring-ring rounded-full p-1 outline-none focus-visible:ring-2"
                aria-label={t("messages.removeRecipient", { name: label(r) })}
                onClick={() => toggle(r)}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {buttons.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {buttons.map((g) => (
            <Button
              key={`${g.kind}-${g.id}`}
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={has(g)}
              disabled={g.count === 0 && !has(g)}
              className={cn(has(g) && "border-primary bg-accent")}
              onClick={() => toggle(g)}
            >
              {has(g) ? <Check /> : <Users />} {label(g)}
              <span className="text-muted-foreground tabular-nums">{g.count}</span>
            </Button>
          ))}
          {classes.length > 1 && (
            <OptionSelect
              className="h-8 w-44"
              aria-label={t("messages.addClass")}
              placeholder={t("messages.addClass")}
              value={null}
              onChange={(id) => {
                const chosen = classes.find((c) => String(c.id) === id);
                if (chosen && !has(chosen)) toggle(chosen);
              }}
              options={classes
                .filter((c) => c.count > 0)
                .map((c) => ({ value: String(c.id), label: `${c.label} (${c.count})` }))}
            />
          )}
        </div>
      )}
      <div className="relative">
        <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
        <Input
          id="mail-to"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder={t("messages.searchPeople")}
          className="pl-9"
          autoComplete="off"
        />
      </div>
      {query.length >= 2 && (
        <div className="max-h-44 overflow-y-auto rounded-lg border">
          {people.isPending ? (
            <Spinner className="mx-auto my-4" />
          ) : (people.data ?? []).length === 0 ? (
            <p className="text-muted-foreground p-3 text-sm">{t("messages.nobody")}</p>
          ) : (
            <ul>
              {(people.data ?? []).map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={has(person(p))}
                    className="hover:bg-muted focus-visible:bg-muted flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm outline-none"
                    onClick={() => {
                      toggle(person(p));
                      setSearch("");
                    }}
                  >
                    <PersonAvatar name={p.name} className="size-7" />
                    <span className="min-w-0 flex-1 truncate">
                      {p.name}
                      <span className="text-muted-foreground"> · {p.detail || t(`people.roles.${p.role}`)}</span>
                    </span>
                    {has(person(p)) && <Check className="size-4" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** Write to people of the same school, one by one or a whole group at once. */
export function ComposeDialog({
  initial = [],
  onClose,
  onSent,
}: {
  initial?: Recipient[];
  onClose: () => void;
  onSent: (id: number) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [to, setTo] = useState<Recipient[]>(initial);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const data = new FormData();
    data.set("to", JSON.stringify(to.map(({ kind, id }) => ({ kind, id }))));
    data.set("subject", subject.trim());
    data.set("body", body.trim());
    if (file) data.set("file", file);
    try {
      const sent = await api.post<MessageDetail>("/messages/", data);
      await queryClient.invalidateQueries({ queryKey: [MAIL_KEY] });
      toast.success(t("messages.sent"));
      onSent(sent.id);
    } catch (err) {
      const refused = err instanceof ApiError ? err.fields.to?.[0] : undefined;
      if (refused) setError(refused);
      else toast.error((err instanceof ApiError && Object.values(err.fields)[0]?.[0]) || errorMessage(err, t));
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("messages.new")}</DialogTitle>
          <DialogDescription>{t("messages.newHint")}</DialogDescription>
        </DialogHeader>
        <form id="mail-form" onSubmit={(event) => void submit(event)} className="grid min-w-0 gap-4">
          <Field label={t("messages.to")} htmlFor="mail-to" error={error ?? undefined}>
            <RecipientPicker
              value={to}
              onChange={(next) => {
                setTo(next);
                setError(null);
              }}
            />
          </Field>
          <Field label={t("messages.subject")} htmlFor="mail-subject">
            <Input id="mail-subject" maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </Field>
          <Field label={t("messages.body")} htmlFor="mail-body">
            <Textarea id="mail-body" className="min-h-36" maxLength={10000} value={body} onChange={(e) => setBody(e.target.value)} />
          </Field>
          <FileField id="mail-file" file={file} onChange={setFile} />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" form="mail-form" disabled={busy || !to.length || !subject.trim() || !body.trim()}>
            <Send /> {busy ? t("messages.sending") : t("messages.send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
