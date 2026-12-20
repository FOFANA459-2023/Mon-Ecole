import { useQueryClient } from "@tanstack/react-query";
import { Ban, KeyRound, Printer } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFormatDateTime } from "@/features/cash/api";
import { api } from "@/lib/api/client";
import type { GuardianLink, NewGuardianLogin } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";

import { LoginTable } from "./LoginTable";
import { printLogins } from "./printLogins";

/** A parent's sign-in, next to their child: give one, give a new password, or suspend it. A parent who works at
 * the school uses their staff account, whose password is not changed from here. */
export function GuardianLogin({
  studentId,
  link,
  canGive,
}: {
  studentId: number;
  link: GuardianLink;
  canGive: boolean;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { dateTime } = useFormatDateTime();
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<NewGuardianLogin | null>(null);
  const [confirming, setConfirming] = useState<"reset" | "suspend" | null>(null);
  const { login } = link;
  const name = link.guardian.full_name;
  const path = `/students/${studentId}/guardians/${link.id}/login/`;

  const give = async () => {
    setBusy(true);
    try {
      const answer = await api.post<NewGuardianLogin>(path);
      if (answer.existing_account) toast.success(t("parentLogin.staffReady", { name }));
      else setCreated(answer);
      await queryClient.invalidateQueries({ queryKey: ["students"] });
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };
  const suspend = async () => {
    try {
      await api.delete(path);
      await queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success(t("studentLogin.suspended"));
    } catch (error) {
      toast.error(errorMessage(error, t));
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {t("parentLogin.title")}
          {login && <StatusBadge status={login.is_active ? "active" : "suspended"} />}
        </p>
        {login ? (
          <>
            <p className="font-mono text-xs break-all">{login.username}</p>
            <p className="text-muted-foreground text-xs">
              {login.staff_account
                ? t("parentLogin.staffAccount")
                : login.last_login
                  ? t("studentLogin.lastLogin", { date: dateTime(login.last_login) })
                  : t("studentLogin.neverSignedIn")}
            </p>
          </>
        ) : (
          <p className="text-muted-foreground text-xs">{t("parentLogin.none")}</p>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {canGive && !login?.staff_account && (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            aria-label={login ? undefined : t("parentLogin.giveTo", { name })}
            onClick={() => (login ? setConfirming("reset") : void give())}
          >
            <KeyRound />
            {!login
              ? t("studentLogin.give")
              : login.is_active
                ? t("studentLogin.newPassword")
                : t("studentLogin.reactivate")}
          </Button>
        )}
        {login?.is_active && (
          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirming("suspend")}>
            <Ban /> {t("studentLogin.suspend")}
          </Button>
        )}
      </div>
      {confirming && (
        <ConfirmDialog
          open
          destructive={confirming === "suspend"}
          onOpenChange={(open) => !open && setConfirming(null)}
          title={t(confirming === "reset" ? "studentLogin.newPassword" : "studentLogin.suspend")}
          description={
            confirming === "reset"
              ? t("studentLogin.resetHint", { name })
              : t(login?.staff_account ? "parentLogin.suspendStaffHint" : "parentLogin.suspendHint", { name })
          }
          confirmLabel={t(confirming === "reset" ? "studentLogin.newPassword" : "studentLogin.suspend")}
          onConfirm={confirming === "reset" ? give : suspend}
        />
      )}
      {created && (
        <Dialog open onOpenChange={(open) => !open && setCreated(null)}>
          <DialogContent className="sm:max-w-lg" onInteractOutside={(event) => event.preventDefault()}>
            <DialogHeader>
              <DialogTitle>{t("studentLogin.readyTitle", { name })}</DialogTitle>
              <DialogDescription>{t("parentLogin.once")}</DialogDescription>
            </DialogHeader>
            <LoginTable logins={[created]} />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() =>
                  printLogins([created], {
                    title: t("parentLogin.title"),
                    address: t("studentLogin.address"),
                    username: t("studentLogin.username"),
                    password: t("studentLogin.password"),
                    note: t("studentLogin.slipNote"),
                  })
                }
              >
                <Printer /> {t("common.print")}
              </Button>
              <Button onClick={() => setCreated(null)}>{t("common.close")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
