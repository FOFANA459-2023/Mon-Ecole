import { Paperclip, X } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/files";
import { errorMessage } from "@/lib/forms";

// What the server accepts for homework and mail (apps/core/files.py COURSEWORK_TYPES).
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx";
const MAX_BYTES = 10 * 1024 * 1024;

/** One attached file: choose, see its name, take it off. */
export function FileField({ id, file, onChange }: { id: string; file: File | null; onChange: (file: File | null) => void }) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const choose = (chosen: File | undefined) => {
    if (chosen && chosen.size > MAX_BYTES) {
      toast.error(t("files.tooLarge"));
      if (input.current) input.current.value = "";
      return;
    }
    onChange(chosen ?? null);
  };
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-label={t("files.attach")}
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
        <Paperclip /> {file ? t("files.replace") : t("files.attach")}
      </Button>
      {file ? (
        <span className="flex min-w-0 items-center gap-1 text-sm">
          <span className="truncate">{file.name}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 shrink-0"
            aria-label={t("files.remove")}
            onClick={() => {
              if (input.current) input.current.value = "";
              onChange(null);
            }}
          >
            <X />
          </Button>
        </span>
      ) : (
        <span className="text-muted-foreground text-xs">{t("files.hint")}</span>
      )}
    </div>
  );
}

/** A file someone else attached: always downloaded, never opened inside the app. */
export function AttachmentButton({ path, name }: { path: string; name: string }) {
  const { t } = useTranslation();
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="max-w-full"
      onClick={() => void downloadFile(path, undefined, name).catch((error) => toast.error(errorMessage(error, t)))}
    >
      <Paperclip /> <span className="truncate">{name}</span>
    </Button>
  );
}
