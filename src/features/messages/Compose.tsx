import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Paperclip, Send, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { EmptyState, QueryError, Spinner } from "@/components/common";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FileField } from "@/components/FileField";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api/client";
import type { Draft, MessageDetail, ReplyAll, ThreadMessage } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";

import { asRecipients, MAIL_KEY, useAudienceLabel, useConversation, useDrafts, usePeople, type Recipient } from "./api";
import { useMailDates } from "./mailDates";
import { MessageHeading } from "./ReadingPane";
import { RecipientField } from "./RecipientField";

const MAX_BODY = 10_000;
const MAX_SUBJECT = 150;

type Start = {
  mode: "new" | "reply" | "forward";
  draft: number | null;
  origin: ThreadMessage | null;
  to: Recipient[];
  cc: Recipient[];
  subject: string;
  body: string;
};

const EMPTY: Start = { mode: "new", draft: null, origin: null, to: [], cc: [], subject: "", body: "" };

/** "Re: Re: Sortie" never: whatever was in front of the subject makes room for the new one. */
const retitle = (prefix: string, subject: string) =>
  `${prefix} ${subject.replace(/^\s*((re|fw|fwd|tr)\s*:\s*)+/i, "")}`.slice(0, MAX_SUBJECT);

/** Writing a message, in the reading pane. What is written is kept in "Drafts" until it is sent. */
function ComposeForm({ start, onClose, onSent }: { start: Start; onClose: () => void; onSent: (id: number) => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ to: start.to, cc: start.cc, subject: start.subject, body: start.body });
  const [showCc, setShowCc] = useState(start.cc.length > 0);
  const [file, setFile] = useState<File | null>(null);
  const [carried, setCarried] = useState(start.mode === "forward" && !!start.origin?.attachment_name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(start.draft !== null);
  const [discarding, setDiscarding] = useState(false);

  // One save at a time, so that two quick ones never make two drafts.
  const latest = useRef(form);
  const changed = useRef(false);
  const closed = useRef(false);
  const draft = useRef(start.draft);
  const saving = useRef<Promise<void>>(Promise.resolve());
  const { mode, origin } = start;
  const originId = origin?.id ?? null;

  const save = useCallback(() => {
    if (!changed.current || closed.current) return;
    changed.current = false;
    saving.current = saving.current.then(async () => {
      if (closed.current) return;
      const data = { ...latest.current, mode, origin: originId };
      try {
        if (draft.current !== null) await api.patch(`/messages/drafts/${draft.current}/`, data);
        else if (data.to.length || data.subject.trim() || data.body.trim()) {
          draft.current = (await api.post<Draft>("/messages/drafts/", data)).id;
        } else return;
        setSaved(true);
        await queryClient.invalidateQueries({
          queryKey: [MAIL_KEY],
          predicate: (q) => q.queryKey[2] === "drafts" || q.queryKey[2] === "folders",
        });
      } catch {
        changed.current = true; // Tried again at the next change, or when leaving.
      }
    });
  }, [mode, originId, queryClient]);

  useEffect(() => {
    latest.current = form;
    if (!changed.current) return;
    const timer = setTimeout(save, 1200);
    return () => clearTimeout(timer);
  }, [form, save]);
  useEffect(() => () => save(), [save]);

  // Whoever opens a folder while the message is going stays in that folder.
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  const change = (part: Partial<typeof form>) => {
    changed.current = true;
    setSaved(false);
    setError(null);
    setForm((current) => ({ ...current, ...part }));
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (form.to.length === 0) {
      setError(t("messages.chooseSomeone"));
      return;
    }
    setBusy(true);
    setError(null);
    closed.current = true;
    await saving.current;
    const data = new FormData();
    const ids = (list: Recipient[]) => JSON.stringify(list.map(({ kind, id }) => ({ kind, id })));
    data.set("to", ids(form.to));
    if (form.cc.length) data.set("cc", ids(form.cc));
    data.set("subject", form.subject.trim());
    data.set("body", form.body.trim());
    if (originId !== null && mode === "reply") data.set("reply_to", String(originId));
    if (originId !== null && mode === "forward" && carried) data.set("forward_of", String(originId));
    if (draft.current !== null) data.set("draft", String(draft.current));
    if (file) data.set("file", file);
    try {
      const sent = await api.post<MessageDetail>("/messages/", data);
      await queryClient.invalidateQueries({ queryKey: [MAIL_KEY] });
      toast.success(t("messages.sent"));
      if (here.current) onSent(sent.id);
    } catch (err) {
      closed.current = false;
      setBusy(false);
      if (!here.current) {
        // Nobody sees the form any more: what was written is kept in "Drafts".
        changed.current = true;
        save();
      }
      const refused = err instanceof ApiError ? err.fields.to?.[0] : undefined;
      if (refused) setError(refused);
      else toast.error((err instanceof ApiError && Object.values(err.fields)[0]?.[0]) || errorMessage(err, t));
    }
  };

  const discard = async () => {
    closed.current = true;
    await saving.current;
    try {
      if (draft.current !== null) await api.delete(`/messages/drafts/${draft.current}/`);
      await queryClient.invalidateQueries({ queryKey: [MAIL_KEY] });
      onClose();
    } catch (err) {
      closed.current = false;
      toast.error(errorMessage(err, t));
    }
  };

  // Nothing written: nothing to ask about.
  const askDiscard = () => {
    if (draft.current === null && !changed.current) onClose();
    else setDiscarding(true);
  };

  const title =
    mode === "reply" ? t("messages.reply") : mode === "forward" ? t("messages.forward") : t("messages.new");
  return (
    <form
      onSubmit={(event) => void send(event)}
      aria-label={title}
      className="flex h-full min-h-[70svh] flex-col lg:min-h-0"
    >
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 sm:px-6">
        <Button type="submit" disabled={busy || !form.subject.trim() || !form.body.trim()}>
          <Send /> {busy ? t("messages.sending") : t("messages.send")}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={askDiscard}>
          <Trash2 /> {t("messages.discard")}
        </Button>
        <span className="text-muted-foreground ml-auto text-xs" role="status">
          {saved && t("messages.draftSaved")}
        </span>
        <Button type="button" variant="ghost" size="icon" aria-label={t("common.close")} disabled={busy} onClick={onClose}>
          <X />
        </Button>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto">
        <div className="px-4 sm:px-6">
          <RecipientField
            id="mail-to"
            label={t("messages.to")}
            value={form.to}
            onChange={(to) => change({ to })}
            autoFocus={start.to.length === 0}
            invalid={error !== null}
          >
            {!showCc && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowCc(true)}>
                {t("messages.cc")}
              </Button>
            )}
          </RecipientField>
          {showCc && (
            <RecipientField id="mail-cc" label={t("messages.cc")} value={form.cc} onChange={(cc) => change({ cc })} />
          )}
          {error && (
            <p className="text-destructive py-1.5 text-sm" role="alert">
              {error}
            </p>
          )}
          <div className="focus-within:border-b-primary flex items-center gap-2 border-b py-1.5">
            <label htmlFor="mail-subject" className="text-muted-foreground w-14 shrink-0 text-sm">
              {t("messages.subject")}
            </label>
            <input
              id="mail-subject"
              maxLength={MAX_SUBJECT}
              value={form.subject}
              onChange={(event) => change({ subject: event.target.value })}
              className="h-8 min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
            />
          </div>
        </div>
        <textarea
          aria-label={t("messages.body")}
          maxLength={MAX_BODY}
          value={form.body}
          onChange={(event) => change({ body: event.target.value })}
          autoFocus={start.to.length > 0}
          className="min-h-48 w-full flex-1 resize-none bg-transparent px-4 py-4 text-[15px] leading-relaxed outline-none sm:px-6"
        />
        <div className="border-t px-4 py-3 sm:px-6">
          {carried && !file && (
            <p className="mb-2 flex items-center gap-2 text-sm">
              <Paperclip className="text-muted-foreground size-4" aria-hidden />
              <span className="truncate">{origin?.attachment_name}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label={t("files.remove")}
                onClick={() => setCarried(false)}
              >
                <X />
              </Button>
            </p>
          )}
          <FileField id="mail-file" file={file} onChange={setFile} />
        </div>
        {mode === "reply" && origin && (
          <div className="bg-muted/40 grid gap-4 border-t px-4 py-5 sm:px-6">
            <MessageHeading message={origin} />
            <p className="max-w-prose text-sm leading-relaxed break-words whitespace-pre-line">{origin.body}</p>
          </div>
        )}
      </div>
      {discarding && (
        <ConfirmDialog
          open
          destructive
          onOpenChange={setDiscarding}
          title={t("messages.discardTitle")}
          description={t("messages.discardHint")}
          confirmLabel={t("messages.discard")}
          onConfirm={discard}
        />
      )}
    </form>
  );
}

/** `what` is the address's "compose": "new", a person's id, "reply:12", "all:12", "forward:12" or "draft:3". */
export function Compose({
  what,
  onClose,
  onSent,
}: {
  what: string;
  onClose: () => void;
  onSent: (id: number) => void;
}) {
  const { t } = useTranslation();
  const label = useAudienceLabel();
  const dates = useMailDates();
  const [kind, value] = what.includes(":") ? what.split(":") : /^\d+$/.test(what) ? ["person", what] : ["new", ""];
  const id = Number(value) || 0;

  const person = usePeople({ ids: value }, kind === "person");
  const drafts = useDrafts(kind === "draft");
  const draft = drafts.data?.results.find((d) => d.id === id);
  const originId = kind === "draft" ? (draft?.origin ?? null) : ["reply", "all", "forward"].includes(kind) ? id : null;
  const origin = useConversation(originId);
  const everyone = useQuery({
    queryKey: [MAIL_KEY, "reply-all", id],
    queryFn: ({ signal }) => api.get<ReplyAll>(`/messages/${id}/reply-all/`, undefined, signal),
    enabled: kind === "all",
  });

  const prepare = (): Start | null => {
    const message = origin.data?.messages.find((m) => m.id === originId) ?? null;
    if (kind === "person") {
      return { ...EMPTY, to: (person.data ?? []).map((p) => ({ kind: "user", id: p.id, label: p.name })) };
    }
    if (kind === "draft") {
      if (!draft) return null;
      return {
        mode: message ? (draft.mode ?? "new") : "new",
        draft: draft.id,
        origin: message,
        to: asRecipients(draft.to ?? []),
        cc: asRecipients(draft.cc ?? []),
        subject: draft.subject ?? "",
        body: draft.body ?? "",
      };
    }
    if (!message) return kind === "new" ? EMPTY : null;
    if (kind === "forward") {
      const heading = [
        t("messages.forwarded"),
        `${t("messages.from")}: ${message.sender.name || t("people.former")}`,
        `${t("common.date")}: ${dates.full(message.created_at)}`,
        `${t("messages.subject")}: ${message.subject}`,
        `${t("messages.to")}: ${message.audiences.map((a) => label(a, message.is_mine)).join(", ")}`,
      ].join("\n");
      return {
        ...EMPTY,
        mode: "forward",
        origin: message,
        subject: retitle(t("messages.prefix.forward"), message.subject),
        body: `\n\n${heading}\n\n${message.body}`.slice(0, MAX_BODY),
      };
    }
    const { sender } = message;
    const author: Recipient[] = sender.id === null ? [] : [{ kind: "user", id: sender.id, label: sender.name }];
    const to = message.is_mine ? asRecipients(message.audiences) : author;
    return {
      ...EMPTY,
      mode: "reply",
      origin: message,
      to: kind === "all" ? asRecipients(everyone.data?.to ?? []) : to,
      cc: kind === "all" ? asRecipients(everyone.data?.cc ?? []) : [],
      subject: retitle(t("messages.prefix.reply"), message.subject),
    };
  };

  const needed = [
    ...(kind === "person" ? [person] : []),
    ...(kind === "draft" ? [drafts] : []),
    ...(originId !== null ? [origin] : []),
    ...(kind === "all" ? [everyone] : []),
  ];
  const failed = needed.find((query) => query.isError);
  // A draft is read afresh: the list may still show it as it was before the last save.
  const pending = needed.some((query) => query.isPending) || (kind === "draft" && drafts.isFetching);

  // Fixed once it is there: a later refresh of the mailbox must not touch what is being written.
  const [start, setStart] = useState<Start | null>(null);
  if (start === null && !failed && !pending) {
    const prepared = prepare();
    if (prepared) setStart(prepared);
  }

  if (start) return <ComposeForm start={start} onClose={onClose} onSent={onSent} />;
  if (failed) {
    return (
      <div className="p-4">
        <QueryError error={failed.error} onRetry={() => void failed.refetch()} />
      </div>
    );
  }
  if (pending) return <Spinner className="mx-auto my-16 size-6" />;
  return <EmptyState title={t("messages.gone")} />;
}
