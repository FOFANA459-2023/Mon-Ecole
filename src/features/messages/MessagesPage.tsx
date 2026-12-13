import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Inbox, MailOpen, Paperclip, Send, SquarePen, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, PageHeader, Pagination, QueryError, Spinner } from "@/components/common";
import { SearchInput } from "@/components/display";
import { AttachmentButton, FileField } from "@/components/FileField";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useFormatDateTime } from "@/features/cash/api";
import { Author } from "@/features/learning/People";
import { useTimeAgo } from "@/features/notifications/useTimeAgo";
import { api } from "@/lib/api/client";
import type { Message, MessageDetail, ThreadMessage } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useUrlState } from "@/lib/useUrlState";
import { cn } from "@/lib/utils";

import { MAIL_KEY, useAudienceLabel, useConversation, useMessages, usePeople } from "./api";
import { ComposeDialog } from "./ComposeDialog";

const DEFAULTS = { box: "inbox", search: "", page: "1", compose: "" };
const PAGE_SIZE = 25;

function MessageRow({ item, box, active }: { item: Message; box: string; active: boolean }) {
  const { t } = useTranslation();
  const ago = useTimeAgo();
  const label = useAudienceLabel();
  const who = box === "sent" ? item.audiences.map((a) => label(a)).join(", ") : item.sender.name || t("people.former");
  return (
    <li>
      <Link
        to={{ pathname: `/messages/${item.id}`, search: box === "sent" ? "?box=sent" : "" }}
        aria-current={active ? "true" : undefined}
        className={cn(
          "hover:bg-muted/50 focus-visible:ring-ring block px-4 py-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
          active && "bg-accent hover:bg-accent",
        )}
      >
        <span className="flex items-baseline gap-2">
          {!item.read && <span className="bg-primary size-2 shrink-0 self-center rounded-full" aria-label={t("messages.unread")} />}
          <span className={cn("min-w-0 flex-1 truncate text-sm", !item.read && "font-semibold")}>{who}</span>
          <span className="text-muted-foreground shrink-0 text-xs">{ago(item.created_at)}</span>
        </span>
        <span className={cn("flex items-center gap-1 text-sm", !item.read && "font-medium")}>
          <span className="truncate">{item.subject}</span>
          {item.attachment_name && <Paperclip className="text-muted-foreground size-3 shrink-0" aria-label={t("learning.hasFile")} />}
        </span>
        <span className="text-muted-foreground block truncate text-xs">{item.excerpt}</span>
      </Link>
    </li>
  );
}

function ThreadItem({ message }: { message: ThreadMessage }) {
  const { t } = useTranslation();
  const { dateTime } = useFormatDateTime();
  const label = useAudienceLabel();
  return (
    <li className="grid gap-3 px-4 py-4 sm:px-6">
      <Author person={message.sender} at={message.created_at}>
        <span className="text-muted-foreground hidden text-xs sm:block">{dateTime(message.created_at)}</span>
      </Author>
      <p className="text-muted-foreground text-xs">
        {t("messages.toLine", { names: message.audiences.map((a) => label(a, message.is_mine)).join(", ") })}
        {message.recipients_count !== null &&
          ` · ${t("messages.opened", { read: message.read_count ?? 0, count: message.recipients_count })}`}
      </p>
      <p className="text-sm leading-relaxed break-words whitespace-pre-line">{message.body}</p>
      {message.attachment_name && (
        <div>
          <AttachmentButton path={`/messages/${message.id}/file/`} name={message.attachment_name} />
        </div>
      )}
    </li>
  );
}

function Conversation({ id, onGone }: { id: number; onGone: () => void }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const label = useAudienceLabel();
  const query = useConversation(id);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Opening a conversation marks it as read on the server: refresh the list and the badge.
  const opened = query.isSuccess;
  useEffect(() => {
    if (!opened) return;
    void queryClient.invalidateQueries({ queryKey: [MAIL_KEY], predicate: (q) => q.queryKey[2] !== "conversation" });
  }, [opened, id, queryClient]);

  if (query.isPending) return <Spinner className="mx-auto my-16 size-6" />;
  if (query.isError) {
    return (
      <div className="p-4">
        <QueryError error={query.error} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  const { messages, subject } = query.data;
  // An answer goes to whoever wrote last — or, after one's own message, to the same people again.
  const last = messages.filter((m) => !m.is_mine).at(-1) ?? messages[messages.length - 1];
  const recipient = last.is_mine ? last.audiences.map((a) => label(a)).join(", ") : last.sender.name;

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const data = new FormData();
    data.set("reply_to", String(last.id));
    data.set("subject", (/^re\s*:/i.test(subject) ? subject : `Re: ${subject}`).slice(0, 150));
    data.set("body", body.trim());
    if (file) data.set("file", file);
    try {
      await api.post<MessageDetail>("/messages/", data);
      setBody("");
      setFile(null);
      await queryClient.invalidateQueries({ queryKey: [MAIL_KEY] });
      toast.success(t("messages.sent"));
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex items-start gap-2 border-b px-4 py-3 sm:px-6">
        <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label={t("common.back")} onClick={onGone}>
          <ArrowLeft />
        </Button>
        <h2 className="min-w-0 flex-1 py-1 text-lg font-semibold break-words">{subject}</h2>
        <Button variant="ghost" size="icon" aria-label={t("messages.delete")} onClick={() => setDeleting(true)}>
          <Trash2 />
        </Button>
      </div>
      <ol className="divide-y">
        {messages.map((message) => (
          <ThreadItem key={message.id} message={message} />
        ))}
      </ol>
      {recipient && (
        <form onSubmit={(event) => void send(event)} className="grid gap-3 border-t px-4 py-4 sm:px-6">
          <Textarea
            rows={4}
            maxLength={10000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-label={t("messages.replyTo", { name: recipient })}
            placeholder={t("messages.replyTo", { name: recipient })}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FileField id="reply-file" file={file} onChange={setFile} />
            <Button type="submit" disabled={busy || !body.trim()}>
              <Send /> {busy ? t("messages.sending") : t("messages.send")}
            </Button>
          </div>
        </form>
      )}
      {deleting && (
        <ConfirmDialog
          open
          destructive
          onOpenChange={setDeleting}
          title={t("messages.deleteTitle")}
          description={t("messages.deleteHint")}
          confirmLabel={t("common.delete")}
          onConfirm={async () => {
            try {
              for (const message of messages) await api.delete(`/messages/${message.id}/`);
              onGone();
              await queryClient.invalidateQueries({
                queryKey: [MAIL_KEY],
                predicate: (q) => q.queryKey[2] !== "conversation",
              });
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

/** The school's internal mail. The list and the open conversation sit side by side on a wide screen. */
export function MessagesPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const openId = id ? Number(id) : null;
  const navigate = useNavigate();
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [search, setSearch] = useState(filters.search);
  const debounced = useDebouncedValue(search.trim(), 300);
  useEffect(() => {
    if (debounced !== filters.search) setFilters({ search: debounced });
  }, [debounced, filters.search, setFilters]);

  const page = Math.max(1, Number(filters.page) || 1);
  const list = useMessages({ box: filters.box, search: filters.search, page });
  // "?compose=12" comes from a "write to the teacher" button; "?compose=new" opens an empty message.
  const target = /^\d+$/.test(filters.compose) ? filters.compose : "";
  const person = usePeople({ ids: target }, target !== "");
  const sentBox = filters.box === "sent";
  const back = () => void navigate({ pathname: "/messages", search: sentBox ? "?box=sent" : "" });

  return (
    <>
      <PageHeader
        title={t("messages.title")}
        description={t("messages.hint")}
        actions={
          <Button onClick={() => setFilters({ compose: "new" })}>
            <SquarePen /> {t("messages.new")}
          </Button>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Card className={cn("gap-0 overflow-hidden py-0", openId !== null && "hidden lg:flex")}>
          <Tabs value={sentBox ? "sent" : "inbox"} onValueChange={(box) => setFilters({ box })} className="gap-0">
            <div className="grid gap-3 border-b p-3">
              <TabsList className="w-full">
                <TabsTrigger value="inbox">
                  <Inbox /> {t("messages.inbox")}
                </TabsTrigger>
                <TabsTrigger value="sent">
                  <Send /> {t("messages.sentBox")}
                </TabsTrigger>
              </TabsList>
              <SearchInput value={search} onChange={setSearch} placeholder={t("messages.search")} />
            </div>
            <TabsContent value={sentBox ? "sent" : "inbox"}>
              {list.isError ? (
                <div className="p-4">
                  <QueryError error={list.error} onRetry={() => void list.refetch()} />
                </div>
              ) : list.isPending ? (
                <Spinner className="mx-auto my-10 size-6" />
              ) : list.data.results.length === 0 ? (
                <EmptyState icon={<MailOpen className="size-7" />} title={t(sentBox ? "messages.noneSent" : "messages.none")} />
              ) : (
                <>
                  <ul className="divide-y lg:max-h-[calc(100svh-20rem)] lg:overflow-y-auto">
                    {list.data.results.map((item) => (
                      <MessageRow key={item.id} item={item} box={filters.box} active={item.id === openId} />
                    ))}
                  </ul>
                  {list.data.count > PAGE_SIZE && (
                    <Pagination
                      page={page}
                      pageSize={PAGE_SIZE}
                      count={list.data.count}
                      onPageChange={(next) => setFilters({ page: String(next) })}
                    />
                  )}
                </>
              )}
            </TabsContent>
          </Tabs>
        </Card>
        <Card className={cn("gap-0 overflow-hidden py-0", openId === null && "hidden lg:flex")}>
          {openId === null ? (
            <EmptyState icon={<MailOpen className="size-8" />} title={t("messages.choose")} />
          ) : (
            <Conversation key={openId} id={openId} onGone={back} />
          )}
        </Card>
      </div>
      {filters.compose && !(target && person.isPending) && (
        <ComposeDialog
          initial={(person.data ?? []).filter(() => target !== "").map((p) => ({ kind: "user", id: p.id, label: p.name }))}
          onClose={() => setFilters({ compose: "" })}
          onSent={(sent) => void navigate(`/messages/${sent}?box=sent`)}
        />
      )}
    </>
  );
}
