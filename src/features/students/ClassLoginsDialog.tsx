import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Printer } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { api } from "@/lib/api/client";
import type { NewLogin } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";

import { LoginTable } from "./LoginTable";
import { printLogins } from "./printLogins";

/** Sign-ins for every student of a class who has none yet, then the list to print and hand out. */
export function ClassLoginsDialog({
  classId,
  className,
  endpoint = "/students/class-logins/",
  onClose,
}: {
  classId: number;
  className: string;
  endpoint?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [logins, setLogins] = useState<NewLogin[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  // The server makes a few at a time; whatever was made stays on screen even if a later step fails.
  const create = async () => {
    setBusy(true);
    try {
      for (;;) {
        const step = await api.post<{ logins: NewLogin[]; remaining: number }>(endpoint, {
          class_group: classId,
        });
        setLogins((current) => [...current, ...step.logins]);
        setRemaining(step.remaining);
        if (step.remaining === 0 || step.logins.length === 0) break;
      }
      await queryClient.invalidateQueries({ queryKey: ["students"] });
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };
  const total = logins.length + (remaining ?? 0);
  const finished = remaining === 0;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-xl" onInteractOutside={(event) => logins.length > 0 && event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t("studentLogin.classTitle", { name: className })}</DialogTitle>
          <DialogDescription>
            {logins.length > 0
              ? t("studentLogin.once")
              : finished
                ? t("studentLogin.allHave")
                : t("studentLogin.classHint")}
          </DialogDescription>
        </DialogHeader>
        {busy && remaining !== null && total > 0 && (
          <Progress value={(logins.length / total) * 100} aria-label={t("studentLogin.creating")} />
        )}
        {logins.length > 0 && <LoginTable logins={logins} />}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {t("common.close")}
          </Button>
          {logins.length > 0 && !busy && (
            <Button
              variant={finished ? "default" : "outline"}
              onClick={() =>
                printLogins(logins, {
                  title: t("studentLogin.classTitle", { name: className }),
                  address: t("studentLogin.address"),
                  username: t("studentLogin.username"),
                  password: t("studentLogin.password"),
                  note: t("studentLogin.slipNote"),
                })
              }
            >
              <Printer /> {t("common.print")}
            </Button>
          )}
          {!finished && (
            <Button onClick={() => void create()} disabled={busy}>
              <KeyRound /> {busy ? t("studentLogin.creating") : t("studentLogin.create")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
