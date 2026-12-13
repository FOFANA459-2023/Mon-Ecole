import { CornerUpLeft, CornerUpRight, Paperclip, ReplyAll } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, type To } from "react-router";

import { PersonAvatar } from "@/components/display";
import { AttachmentButton } from "@/components/FileField";
import { Button } from "@/components/ui/button";
import type { MessageDetail, ThreadMessage } from "@/lib/api/types";

import { useAudienceLabel, useMailAction } from "./api";
import { useMailDates } from "./mailDates";

/** From, To, Cc, date — the heading every email has. */
export function MessageHeading({ message }: { message: ThreadMessage }) {
  const { t } = useTranslation();
  const dates = useMailDates();
  const label = useAudienceLabel();
  const { sender } = message;
  const what = sender.detail || (sender.role !== "former" ? t(`people.roles.${sender.role}`) : "");
  const names = (list: ThreadMessage["audiences"]) => list.map((a) => label(a, message.is_mine)).join(", ");
  return (
    <div className="flex items-start gap-3">
      <PersonAvatar name={sender.name || "?"} className="size-10" />
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <p className="min-w-0">
            <span className="font-semibold">{sender.name || t("people.former")}</span>
            {what && <span className="text-muted-foreground"> ({what})</span>}
          </p>
          <time dateTime={message.created_at} className="text-muted-foreground text-xs">
            {dates.full(message.created_at)}
          </time>
        </div>
        <p className="text-muted-foreground break-words">
          {t("messages.to")}: <span className="text-foreground">{names(message.audiences)}</span>
        </p>
        {message.cc.length > 0 && (
          <p className="text-muted-foreground break-words">
            {t("messages.cc")}: <span className="text-foreground">{names(message.cc)}</span>
          </p>
        )}
        {message.recipients_count !== null && (
          <p className="text-muted-foreground">
            {t("messages.opened", { read: message.read_count ?? 0, count: message.recipients_count })}
          </p>
        )}
      </div>
    </div>
  );
}

/** The open message, then the rest of its conversation as a list one can open — an email, not a chat. */
export function ReadingPane({ detail, linkTo, onReply }: {
  detail: MessageDetail;
  linkTo: (id: number) => To;
  onReply: (mode: "reply" | "all" | "forward") => void;
}) {
  const { t } = useTranslation();
  const dates = useMailDates();
  const act = useMailAction();
  const message = detail.messages.find((m) => m.id === detail.id);
  const others = detail.messages.filter((m) => m.id !== detail.id).reverse();

  // Read once it has been opened. "Mark as unread" afterwards stays: this runs once per opening.
  const marked = useRef(false);
  const unread = message !== undefined && !message.read;
  useEffect(() => {
    if (marked.current) return;
    marked.current = true;
    if (unread) void act("read", [detail.id]);
  }, [act, detail.id, unread]);

  if (!message) return null;
  const to = [...message.audiences, ...message.cc];
  const many = to.length > 1 || to.some((audience) => audience.kind !== "user");
  return (
    <article className="h-full overflow-y-auto">
      <div className="grid gap-5 px-5 py-5 sm:px-7">
        <h2 className="text-xl leading-snug font-semibold break-words">{message.subject}</h2>
        <MessageHeading message={message} />
        {message.attachment_name && (
          <div className="border-y py-3">
            <p className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs">
              <Paperclip className="size-3.5" aria-hidden /> {t("messages.attachment")}
            </p>
            <AttachmentButton path={`/messages/${message.id}/file/`} name={message.attachment_name} />
          </div>
        )}
        <div className="max-w-prose text-[15px] leading-relaxed break-words whitespace-pre-line">{message.body}</div>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => onReply("reply")}>
            <CornerUpLeft /> {t("messages.reply")}
          </Button>
          {many && (
            <Button variant="outline" size="sm" onClick={() => onReply("all")}>
              <ReplyAll /> {t("messages.replyAll")}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => onReply("forward")}>
            <CornerUpRight /> {t("messages.forward")}
          </Button>
        </div>
      </div>
      {others.length > 0 && (
        <section aria-labelledby="mail-thread" className="border-t">
          <h3 id="mail-thread" className="text-muted-foreground px-5 pt-4 pb-2 text-sm font-medium sm:px-7">
            {t("messages.thread", { count: others.length })}
          </h3>
          <ul className="divide-y border-t">
            {others.map((m) => (
              <li key={m.id}>
                <Link
                  to={linkTo(m.id)}
                  className="hover:bg-muted/60 focus-visible:ring-ring flex items-baseline gap-3 px-5 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset sm:px-7"
                >
                  <span className={m.read ? "w-32 shrink-0 truncate" : "w-32 shrink-0 truncate font-semibold"}>
                    {m.is_mine ? t("messages.me") : m.sender.name || t("people.former")}
                  </span>
                  <span className="text-muted-foreground min-w-0 flex-1 truncate">{m.excerpt}</span>
                  <span className="text-muted-foreground shrink-0 text-xs">{dates.short(m.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
