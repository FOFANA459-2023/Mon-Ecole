import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Mail,
  MailOpen,
  ReplyAll,
  SquarePen,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import { EmptyState, Pagination, QueryError, Spinner } from "@/components/common";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SearchInput } from "@/components/display";
import { OptionSelect } from "@/components/pickers";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api/client";
import type { MailAction } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { useUrlState } from "@/lib/useUrlState";
import { cn } from "@/lib/utils";

import { BOXES, MAIL_KEY, useConversation, useDrafts, useMailAction, useMessages, type Box } from "./api";
import { Compose } from "./Compose";
import { FolderList } from "./FolderList";
import { DraftList, MessageList } from "./MessageList";
import { ReadingPane } from "./ReadingPane";

const DEFAULTS = { box: "inbox", search: "", scope: "box", show: "", page: "1", compose: "" };
const PAGE_SIZE = 50;
const SHOW = ["unread", "flagged", "files"] as const;
/** What takes a message out of the folder one is looking at. */
const LEAVING: MailAction[] = ["delete", "restore", "purge", "archive", "inbox"];

function Command({
  icon: Icon,
  label,
  onClick,
  disabled,
  className,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("max-xl:size-8 max-xl:px-0", className)}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon /> <span className="hidden xl:inline">{label}</span>
    </Button>
  );
}

const Divider = () => <span className="bg-border mx-1 h-5 w-px shrink-0" aria-hidden />;

/** The school's mail, laid out as an email program: folders, the list, the open message, the commands above. */
export function MessagesPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const openId = id ? Number(id) : null;
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const run = useMailAction();

  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [search, setSearch] = useState(filters.search);
  const debounced = useDebouncedValue(search.trim(), 300);
  useEffect(() => {
    if (debounced !== filters.search) setFilters({ search: debounced });
  }, [debounced, filters.search, setFilters]);

  const box = BOXES.find((name) => name === filters.box) ?? "inbox";
  const show = SHOW.find((name) => name === filters.show) ?? null;
  const page = Math.max(1, Number(filters.page) || 1);
  const everywhere = filters.scope === "all" && filters.search !== "";
  const inDrafts = box === "drafts" && !everywhere;
  const list = useMessages(
    {
      box: everywhere ? "all" : box,
      search: filters.search || undefined,
      show: show ?? undefined,
      page,
      page_size: PAGE_SIZE,
    },
    !inDrafts,
  );
  const drafts = useDrafts(inDrafts);
  const conversation = useConversation(openId);
  const open = conversation.data?.messages.find((m) => m.id === openId);
  const items = list.data?.results ?? [];

  // Ticked messages belong to the list they were ticked in.
  const place = [box, filters.search, filters.scope, show, page].join("|");
  const [ticked, setTicked] = useState<{ place: string; ids: number[] }>({ place, ids: [] });
  const selected = ticked.place === place ? ticked.ids.filter((pk) => items.some((m) => m.id === pk)) : [];
  const select = (ids: number[]) => setTicked({ place, ids });

  const [confirm, setConfirm] = useState<{ what: "purge" | "empty" | "draft"; ids: number[] } | null>(null);

  // Moving around keeps the folder and the search, and leaves any writing behind (it is in "Drafts").
  const linkTo = (pk: number | null) => {
    const params = new URLSearchParams(location.search);
    params.delete("compose");
    return { pathname: pk === null ? "/messages" : `/messages/${pk}`, search: params.toString() };
  };
  const compose = (what: string) => setFilters({ compose: what, page: filters.page });
  const changeBox = (next: Box) => {
    setSearch("");
    void navigate({ pathname: "/messages", search: next === "inbox" ? "" : `?box=${next}` });
  };

  // The commands apply to the ticked messages, else to the open one.
  const targets = selected.length > 0 ? items.filter((m) => selected.includes(m.id)) : open ? [open] : [];
  const ids = targets.map((m) => m.id);
  const received = targets.filter((m) => !m.is_mine);
  const single = selected.length === 0 && open !== undefined;
  const allDeleted = targets.length > 0 && targets.every((m) => m.folder === "deleted");
  const allArchived = received.length > 0 && received.every((m) => m.folder === "archive");
  const allFlagged = received.length > 0 && received.every((m) => m.flagged);
  const anyUnread = received.some((m) => !m.read);

  const act = async (action: MailAction, on: number[] = ids) => {
    const leaving = LEAVING.includes(action);
    // Closed first: the open message would otherwise be asked for again once it is gone for good.
    if (leaving && openId !== null && on.includes(openId)) void navigate(linkTo(null));
    if (!(await run(action, on))) return;
    if (leaving) select([]);
    if (action === "delete" || action === "archive") {
      toast.success(t(action === "delete" ? "messages.moved" : "messages.archived", { count: on.length }), {
        action: { label: t("messages.undo"), onClick: () => void run(action === "delete" ? "restore" : "inbox", on) },
      });
    }
  };

  const confirmed = async () => {
    if (!confirm) return;
    if (confirm.what === "purge") return act("purge", confirm.ids);
    try {
      void navigate(linkTo(null));
      if (confirm.what === "empty") await api.post("/messages/empty-deleted/");
      else await api.delete(`/messages/drafts/${confirm.ids[0]}/`);
      await queryClient.invalidateQueries({ queryKey: [MAIL_KEY] });
    } catch (error) {
      toast.error(errorMessage(error, t));
    }
  };

  const reading = openId !== null || filters.compose !== "";
  const openDraft = filters.compose.startsWith("draft:") ? Number(filters.compose.slice(6)) : null;
  const status = inDrafts ? drafts : list;

  return (
    <div className="bg-card flex flex-col overflow-hidden rounded-xl border shadow-sm lg:h-[calc(100svh-6.5rem)] lg:min-h-[32rem]">
      <h1 className="sr-only">{t("messages.title")}</h1>
      <div className={cn("flex flex-wrap items-center gap-2 border-b px-3 py-2.5", reading && "max-lg:hidden")}>
        <Button onClick={() => compose("new")}>
          <SquarePen /> {t("messages.new")}
        </Button>
        <SearchInput value={search} onChange={setSearch} placeholder={t("messages.search")} className="min-w-44 flex-1" />
        {search.trim() !== "" && (
          <OptionSelect
            className="w-40 max-lg:flex-1"
            aria-label={t("messages.scope.label")}
            value={filters.scope === "all" ? "all" : "box"}
            onChange={(scope) => setFilters({ scope: scope ?? "box" })}
            options={[
              { value: "box", label: t("messages.scope.box") },
              { value: "all", label: t("messages.scope.all") },
            ]}
          />
        )}
        <div className="max-lg:flex-1 lg:w-40 xl:hidden">
          <OptionSelect
            className="w-full"
            aria-label={t("messages.folders")}
            value={box}
            onChange={(next) => next && changeBox(next)}
            options={BOXES.map((name) => ({ value: name, label: t(`messages.boxes.${name}`) }))}
          />
        </div>
      </div>

      <div
        role="toolbar"
        aria-label={t("common.actions")}
        className={cn(
          "flex min-h-11 flex-wrap items-center gap-0.5 border-b px-2 py-1",
          filters.compose && "max-lg:hidden",
        )}
      >
        {openId !== null && (
          <Command
            icon={ArrowLeft}
            label={t("common.back")}
            className="lg:hidden"
            onClick={() => void navigate(linkTo(null))}
          />
        )}
        {allDeleted ? (
          <>
            <Command icon={Undo2} label={t("messages.restore")} onClick={() => void act("restore")} />
            <Command icon={Trash2} label={t("messages.purge")} onClick={() => setConfirm({ what: "purge", ids })} />
          </>
        ) : (
          <>
            <Command
              icon={Trash2}
              label={t("common.delete")}
              disabled={ids.length === 0}
              onClick={() => void act("delete")}
            />
            {allArchived ? (
              <Command icon={ArchiveRestore} label={t("messages.toInbox")} onClick={() => void act("inbox")} />
            ) : (
              <Command
                icon={Archive}
                label={t("messages.archive")}
                disabled={received.length === 0}
                onClick={() =>
                  void act(
                    "archive",
                    received.map((m) => m.id),
                  )
                }
              />
            )}
          </>
        )}
        <Divider />
        <Command
          icon={CornerUpLeft}
          label={t("messages.reply")}
          disabled={!single}
          onClick={() => compose(`reply:${openId}`)}
        />
        <Command
          icon={ReplyAll}
          label={t("messages.replyAll")}
          disabled={!single}
          onClick={() => compose(`all:${openId}`)}
        />
        <Command
          icon={CornerUpRight}
          label={t("messages.forward")}
          disabled={!single}
          onClick={() => compose(`forward:${openId}`)}
        />
        <Divider />
        <Command
          icon={Flag}
          label={t(allFlagged ? "messages.unflag" : "messages.flag")}
          disabled={received.length === 0}
          onClick={() => void act(allFlagged ? "unflag" : "flag")}
        />
        <Command
          icon={anyUnread ? MailOpen : Mail}
          label={t(anyUnread ? "messages.markRead" : "messages.markUnread")}
          disabled={received.length === 0}
          onClick={() => void act(anyUnread ? "read" : "unread")}
        />
        {box === "deleted" && items.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive ml-auto"
            onClick={() => setConfirm({ what: "empty", ids: [] })}
          >
            {t("messages.emptyFolder")}
          </Button>
        )}
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[11.5rem_20rem_minmax(0,1fr)]">
        <div className="hidden min-h-0 border-r xl:block">
          <FolderList box={box} onChange={changeBox} />
        </div>
        <div className={cn("flex min-h-0 min-w-0 flex-col lg:border-r", reading && "max-lg:hidden")}>
          <div className="flex h-11 shrink-0 items-center gap-2 border-b pr-2 pl-3">
            {!inDrafts && (
              <Checkbox
                aria-label={t("messages.selectAll")}
                disabled={items.length === 0}
                checked={selected.length > 0 && (selected.length === items.length || "indeterminate")}
                onCheckedChange={() => select(selected.length === items.length ? [] : items.map((m) => m.id))}
              />
            )}
            <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
              {selected.length > 0
                ? t("messages.selected", { count: selected.length })
                : t(everywhere ? "messages.scope.all" : `messages.boxes.${box}`)}
            </h2>
            {!inDrafts && (
              <OptionSelect
                className="h-8 w-32 border-0 shadow-none"
                aria-label={t("messages.show.label")}
                allLabel={t("messages.show.all")}
                value={show}
                onChange={(value) => setFilters({ show: value ?? "" })}
                options={SHOW.map((name) => ({ value: name, label: t(`messages.show.${name}`) }))}
              />
            )}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {status.isError ? (
              <div className="p-4">
                <QueryError error={status.error} onRetry={() => void status.refetch()} />
              </div>
            ) : status.isPending ? (
              <Spinner className="mx-auto my-10 size-6" />
            ) : inDrafts ? (
              <DraftList
                items={drafts.data?.results ?? []}
                openId={openDraft}
                onOpen={(pk) => compose(`draft:${pk}`)}
                onDelete={(pk) => setConfirm({ what: "draft", ids: [pk] })}
              />
            ) : (
              <MessageList
                items={items}
                empty={t(filters.search || show ? "messages.empty.search" : `messages.empty.${box}`)}
                openId={openId}
                selected={selected}
                linkTo={linkTo}
                onSelect={select}
                onAction={(action, on) => void act(action, on)}
              />
            )}
          </div>
          {!inDrafts && (list.data?.count ?? 0) > PAGE_SIZE && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              count={list.data?.count ?? 0}
              onPageChange={(next) => setFilters({ page: String(next) })}
            />
          )}
        </div>
        <div className={cn("min-h-0 min-w-0", !reading && "max-lg:hidden")}>
          {filters.compose ? (
            <Compose
              key={filters.compose}
              what={filters.compose}
              onClose={() => compose("")}
              onSent={() => compose("")}
            />
          ) : openId === null ? (
            <div className="flex h-full items-center justify-center">
              <EmptyState icon={<Mail className="size-8" />} title={t("messages.choose")} />
            </div>
          ) : conversation.isError ? (
            <div className="p-4">
              <QueryError error={conversation.error} onRetry={() => void conversation.refetch()} />
            </div>
          ) : conversation.isPending ? (
            <Spinner className="mx-auto my-16 size-6" />
          ) : (
            <ReadingPane
              key={openId}
              detail={conversation.data}
              linkTo={linkTo}
              onReply={(how) => compose(`${how}:${openId}`)}
            />
          )}
        </div>
      </div>

      {confirm && (
        <ConfirmDialog
          open
          destructive
          onOpenChange={(value) => !value && setConfirm(null)}
          title={t(confirm.what === "draft" ? "messages.discardTitle" : `messages.${confirm.what}Title`, {
            count: confirm.ids.length,
          })}
          description={t(confirm.what === "draft" ? "messages.discardHint" : "messages.purgeHint")}
          confirmLabel={t(confirm.what === "empty" ? "messages.emptyFolder" : "common.delete")}
          onConfirm={confirmed}
        />
      )}
    </div>
  );
}
