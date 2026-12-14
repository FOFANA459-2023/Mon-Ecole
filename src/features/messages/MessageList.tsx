import { Flag, MailOpen, Paperclip, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, type To } from "react-router";

import { EmptyState } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { Draft, MailAction, Message } from "@/lib/api/types";
import { cn } from "@/lib/utils";

import { useAudienceLabel } from "./api";
import { useMailDates } from "./mailDates";

const ROW =
  "focus-visible:ring-ring block py-2.5 pr-3 pl-9 outline-none focus-visible:ring-2 focus-visible:ring-inset";

/** The same three lines whatever the folder: who and when, the subject, the first words. */
function Lines({ who, when, subject, excerpt, unread, icons }: {
  who: ReactNode;
  when: string;
  subject: string;
  excerpt: string;
  unread?: boolean;
  icons?: ReactNode;
}) {
  return (
    <>
      <span className="flex items-baseline gap-2">
        <span className={cn("min-w-0 flex-1 truncate text-sm", unread && "font-semibold")}>{who}</span>
        <span className={cn("shrink-0 text-xs tabular-nums", unread ? "text-primary font-semibold" : "text-muted-foreground")}>
          {when}
        </span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className={cn("min-w-0 flex-1 truncate text-sm", unread && "text-primary font-semibold")}>{subject}</span>
        {icons}
      </span>
      <span className="text-muted-foreground block truncate text-xs leading-5">{excerpt || " "}</span>
    </>
  );
}

function MessageRow({ item, to, active, checked, onCheck, onAction }: {
  item: Message;
  to: To;
  active: boolean;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  onAction: (action: MailAction, ids: number[]) => void;
}) {
  const { t } = useTranslation();
  const dates = useMailDates();
  const label = useAudienceLabel();
  const unread = !item.read;
  const who = item.is_mine
    ? t("messages.toLine", { names: item.audiences.map((a) => label(a)).join(", ") })
    : item.sender.name || t("people.former");
  return (
    <li
      className={cn(
        "group hover:bg-muted/60 relative border-b",
        (active || checked) && "bg-accent hover:bg-accent",
      )}
    >
      {unread && <span className="bg-primary absolute inset-y-0 left-0 w-1" aria-hidden />}
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onCheck(value === true)}
        aria-label={t("messages.select", { subject: item.subject })}
        className="bg-card absolute top-3 left-3 z-10"
      />
      <Link to={to} aria-current={active ? "true" : undefined} className={ROW}>
        {unread && <span className="sr-only">{t("messages.unread")}</span>}
        <Lines
          who={who}
          when={dates.short(item.created_at)}
          subject={item.subject}
          excerpt={item.excerpt}
          unread={unread}
          icons={
            <>
              {item.attachment_name && (
                <Paperclip className="text-muted-foreground size-3.5 shrink-0" aria-label={t("learning.hasFile")} />
              )}
              {item.flagged && (
                <Flag className="fill-destructive text-destructive size-3.5 shrink-0" aria-label={t("messages.boxes.flagged")} />
              )}
            </>
          }
        />
      </Link>
      <div className="bg-card absolute right-2 bottom-1.5 hidden rounded-md border shadow-xs group-focus-within:flex group-hover:flex">
        {!item.is_mine && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label={t(item.flagged ? "messages.unflag" : "messages.flag")}
            onClick={() => onAction(item.flagged ? "unflag" : "flag", [item.id])}
          >
            <Flag className={cn("size-3.5", item.flagged && "fill-destructive text-destructive")} />
          </Button>
        )}
        {item.folder !== "deleted" && (
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            aria-label={t("messages.deleteOne", { subject: item.subject })}
            onClick={() => onAction("delete", [item.id])}
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
    </li>
  );
}

/** A folder's messages, under the day they came. */
export function MessageList({ items, empty, openId, selected, linkTo, onSelect, onAction }: {
  items: Message[];
  empty: string;
  openId: number | null;
  selected: number[];
  linkTo: (id: number) => To;
  onSelect: (ids: number[]) => void;
  onAction: (action: MailAction, ids: number[]) => void;
}) {
  const dates = useMailDates();
  if (items.length === 0) return <EmptyState icon={<MailOpen className="size-7" />} title={empty} />;
  const periods: { name: string; items: Message[] }[] = [];
  for (const item of items) {
    const name = dates.period(item.created_at);
    if (periods.at(-1)?.name === name) periods.at(-1)!.items.push(item);
    else periods.push({ name, items: [item] });
  }
  return periods.map((period) => (
    <section key={period.name} aria-label={period.name}>
      <h3 className="bg-muted/50 text-muted-foreground border-b px-3 py-1 text-xs font-medium">{period.name}</h3>
      <ul>
        {period.items.map((item) => (
          <MessageRow
            key={item.id}
            item={item}
            to={linkTo(item.id)}
            active={item.id === openId}
            checked={selected.includes(item.id)}
            onCheck={(checked) => onSelect(checked ? [...selected, item.id] : selected.filter((id) => id !== item.id))}
            onAction={onAction}
          />
        ))}
      </ul>
    </section>
  ));
}

export function DraftList({ items, openId, onOpen, onDelete }: {
  items: Draft[];
  openId: number | null;
  onOpen: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  const { t } = useTranslation();
  const dates = useMailDates();
  const label = useAudienceLabel();
  if (items.length === 0) return <EmptyState icon={<MailOpen className="size-7" />} title={t("messages.empty.drafts")} />;
  return (
    <ul>
      {items.map((draft) => {
        const names = (draft.to ?? []).map((r) => label(r)).join(", ");
        const subject = draft.subject || t("messages.noSubject");
        return (
          <li
            key={draft.id}
            className={cn("group hover:bg-muted/60 relative border-b", draft.id === openId && "bg-accent hover:bg-accent")}
          >
            <button type="button" className={cn(ROW, "w-full pl-3 text-left")} onClick={() => onOpen(draft.id)}>
              <Lines
                who={
                  <>
                    <span className="text-destructive">{t("messages.draft")}</span>
                    {names && ` ${names}`}
                  </>
                }
                when={dates.short(draft.updated_at)}
                subject={subject}
                excerpt={draft.body ?? ""}
              />
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="bg-card absolute right-2 bottom-1.5 size-7 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
              aria-label={t("messages.deleteOne", { subject })}
              onClick={() => onDelete(draft.id)}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
