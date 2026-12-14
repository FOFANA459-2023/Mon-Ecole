import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { PersonAvatar } from "@/components/display";
import { Badge } from "@/components/ui/badge";
import { useTimeAgo } from "@/features/notifications/useTimeAgo";
import type { Person } from "@/lib/api/types";

/** Who wrote something: their name, and what they are in the school. Teachers stand out by a small label. */
export function Author({ person, at, children }: { person: Person; at: string; children?: ReactNode }) {
  const { t } = useTranslation();
  const ago = useTimeAgo();
  const name = person.name || t("people.former");
  return (
    <div className="flex items-center gap-2.5">
      <PersonAvatar name={name} className="size-8" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
          <span className="font-medium">{name}</span>
          {person.role !== "student" && person.role !== "former" && (
            <Badge variant="secondary" className="text-[11px]">
              {t(`people.roles.${person.role}`)}
            </Badge>
          )}
          {person.role === "student" && person.detail && (
            <span className="text-muted-foreground text-xs">{person.detail}</span>
          )}
        </p>
        <p className="text-muted-foreground text-xs">{ago(at)}</p>
      </div>
      {children}
    </div>
  );
}
