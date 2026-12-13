import { Archive, Flag, Inbox, PencilLine, Send, Trash2, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { BOXES, useFolderCounts, type Box } from "./api";

const ICONS: Record<Box, LucideIcon> = {
  inbox: Inbox,
  flagged: Flag,
  drafts: PencilLine,
  sent: Send,
  archive: Archive,
  deleted: Trash2,
};

export function FolderList({ box, onChange }: { box: Box; onChange: (box: Box) => void }) {
  const { t } = useTranslation();
  const counts = useFolderCounts().data;
  return (
    <nav aria-label={t("messages.folders")} className="h-full overflow-y-auto p-2">
      <ul className="grid gap-0.5">
        {BOXES.map((name) => {
          const Icon = ICONS[name];
          const count = name === "inbox" ? counts?.unread : name === "drafts" ? counts?.drafts : 0;
          const active = name === box;
          return (
            <li key={name}>
              <button
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => onChange(name)}
                className={cn(
                  "hover:bg-muted focus-visible:ring-ring flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm outline-none focus-visible:ring-2",
                  active && "bg-accent text-accent-foreground hover:bg-accent font-semibold",
                )}
              >
                <Icon className={cn("size-4 shrink-0", !active && "text-muted-foreground")} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{t(`messages.boxes.${name}`)}</span>
                {!!count && <span className={cn("text-xs tabular-nums", name === "inbox" && "text-primary font-semibold")}>{count}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
