import { Users, X } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { PersonAvatar } from "@/components/display";
import type { Person } from "@/lib/api/types";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { cn } from "@/lib/utils";

import { useAudienceLabel, useAudiences, usePeople, type Recipient } from "./api";

type Option = Recipient & { count?: number; person?: Person };

const keyOf = (r: Recipient) => `${r.kind}-${r.id}`;
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** The "To" and "Cc" lines: names in a row, suggestions while typing, and the groups one may write to. */
export function RecipientField({ id, label, value, onChange, autoFocus, invalid, children }: {
  id: string;
  label: string;
  value: Recipient[];
  onChange: (value: Recipient[]) => void;
  autoFocus?: boolean;
  invalid?: boolean;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const nameOf = useAudienceLabel();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const query = useDebouncedValue(text.trim(), 200);
  const audiences = useAudiences();
  const people = usePeople({ q: query }, query.length >= 2);

  const taken = new Set(value.map(keyOf));
  const groups: Option[] = (audiences.data ?? [])
    .map((a) => ({ kind: a.kind, id: a.id ?? null, label: a.label, count: a.count }))
    .filter((g) => g.count > 0 && plain(nameOf(g)).includes(plain(text.trim())));
  const found: Option[] =
    text.trim().length >= 2 ? (people.data ?? []).map((p) => ({ kind: "user", id: p.id, label: p.name, person: p })) : [];
  const options = [...groups, ...found].filter((o) => !taken.has(keyOf(o)));
  const active = Math.min(at, options.length - 1);
  const waiting = text.trim().length >= 2 && (query !== text.trim() || people.isPending);

  const add = ({ kind, id: pk, label: name }: Option) => {
    onChange([...value, { kind, id: pk, label: name }]);
    setText("");
    setAt(0);
    setOpen(false);
    input.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Backspace" && !text && value.length > 0) onChange(value.slice(0, -1));
    else if (event.key === "Escape") setOpen(false);
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (options.length) setAt((active + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (open && options[active]) add(options[active]);
    }
  };
  const showList = open && (options.length > 0 || text.trim().length >= 2);

  return (
    <div
      className={cn("focus-within:border-b-primary relative flex items-start gap-2 border-b py-1.5", invalid && "border-b-destructive")}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
    >
      <label htmlFor={id} className="text-muted-foreground w-14 shrink-0 pt-1.5 text-sm">
        {label}
      </label>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {value.map((r) => (
          <span key={keyOf(r)} className="bg-secondary text-secondary-foreground flex max-w-full items-center rounded-md pl-2 text-sm">
            {r.kind !== "user" && <Users className="mr-1.5 size-3.5 shrink-0" aria-hidden />}
            <span className="truncate">{nameOf(r)}</span>
            <button
              type="button"
              className="hover:text-destructive focus-visible:ring-ring rounded-md p-1.5 outline-none focus-visible:ring-2"
              aria-label={t("messages.removeRecipient", { name: nameOf(r) })}
              onClick={() => onChange(value.filter((other) => keyOf(other) !== keyOf(r)))}
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && options[active] ? `${listId}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          // Compose opens because the person asked for it: the first thing to fill in has the cursor.
          autoFocus={autoFocus}
          className="placeholder:text-muted-foreground h-8 min-w-32 flex-1 bg-transparent text-sm outline-none"
          placeholder={value.length === 0 ? t("messages.searchPeople") : undefined}
          value={text}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setText(event.target.value);
            setAt(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      {children}
      {showList && (
        <div className="bg-popover absolute top-full right-0 left-14 z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border p-1 shadow-md">
          {options.length === 0 && (
            <p className="text-muted-foreground p-2.5 text-sm" role="status">
              {t(waiting ? "common.loading" : "messages.nobody")}
            </p>
          )}
          <ul id={listId} role="listbox" aria-label={label}>
            {options.map((option, index) => (
              <li
                key={keyOf(option)}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                className={cn("flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm", index === active && "bg-accent")}
                onMouseEnter={() => setAt(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => add(option)}
              >
                {option.person ? (
                  <PersonAvatar name={option.label} className="size-7" />
                ) : (
                  <span className="bg-primary/10 text-primary flex size-7 items-center justify-center rounded-full">
                    <Users className="size-3.5" aria-hidden />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate">{nameOf(option)}</span>
                <span className="text-muted-foreground shrink-0 text-xs">
                  {option.person
                    ? option.person.detail || t(`people.roles.${option.person.role}`)
                    : t("messages.people", { count: option.count ?? 0 })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
