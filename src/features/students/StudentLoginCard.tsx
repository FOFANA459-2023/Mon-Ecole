import { useQueryClient } from "@tanstack/react-query";
import { Ban, KeyRound, Printer } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/display";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFormatDateTime } from "@/features/cash/api";
import { api } from "@/lib/api/client";
import type { NewLogin, Student } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";

import { LoginTable } from "./LoginTable";
import { printLogins } from "./printLogins";

/** The student's own sign-in: give one, give a new password when they forgot theirs, or suspend it. */
export function StudentLoginCard({ student }: { student: Student }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { dateTime } = useFormatDateTime();
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<NewLogin | null>(null);
  const [confirming, setConfirming] = useState<"reset" | "suspend" | null>(null);
  const login = student.login;

  const give = async () => {
    setBusy(true);
    try {
      setCreated(await api.post<NewLogin>(`/students/${student.id}/login/`));
      await queryClient.invalidateQueries({ queryKey: ["students"] });
    } catch (error) {
      toast.error(errorMessage(error, t));
    } finally {
      setBusy(false);
    }
  };
  const suspend = async () => {
    try {
      await api.delete(`/students/${student.id}/login/`);
      await queryClient.invalidateQueries({ queryKey: ["students"] });
      toast.success(t("studentLogin.suspended"));
    } catch (error) {
      toast.error(errorMessage(error, t));
    }
  };

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {t("studentLogin.title")}
          {login && <StatusBadge status={login.is_active ? "active" : "suspended"} />}
        </CardTitle>
        <CardDescription>{t("studentLogin.hint")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        {login ? (
          <div className="text-sm">
            <p>
              {t("studentLogin.username")} <code className="font-mono font-semibold">{login.username}</code>
            </p>
            <p className="text-muted-foreground text-xs">
              {login.last_login
                ? t("studentLogin.lastLogin", { date: dateTime(login.last_login) })
                : t("studentLogin.neverSignedIn")}
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">{t("studentLogin.none")}</p>
        )}
        {student.status === "active" && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant={login ? "outline" : "default"}
              disabled={busy}
              onClick={() => (login ? setConfirming("reset") : void give())}
            >
              <KeyRound />
              {!login
                ? t("studentLogin.give")
                : login.is_active
                  ? t("studentLogin.newPassword")
                  : t("studentLogin.reactivate")}
            </Button>
            {login?.is_active && (
              <Button variant="ghost" className="text-destructive" onClick={() => setConfirming("suspend")}>
                <Ban /> {t("studentLogin.suspend")}
              </Button>
            )}
          </div>
        )}
      </CardContent>
      {confirming && (
        <ConfirmDialog
          open
          destructive={confirming === "suspend"}
          onOpenChange={(open) => !open && setConfirming(null)}
          title={t(confirming === "reset" ? "studentLogin.newPassword" : "studentLogin.suspend")}
          description={t(confirming === "reset" ? "studentLogin.resetHint" : "studentLogin.suspendHint", {
            name: student.full_name,
          })}
          confirmLabel={t(confirming === "reset" ? "studentLogin.newPassword" : "studentLogin.suspend")}
          onConfirm={confirming === "reset" ? give : suspend}
        />
      )}
      {created && (
        <Dialog open onOpenChange={(open) => !open && setCreated(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("studentLogin.readyTitle", { name: created.full_name })}</DialogTitle>
              <DialogDescription>{t("studentLogin.once")}</DialogDescription>
            </DialogHeader>
            <LoginTable logins={[created]} />
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() =>
                  printLogins([created], {
                    title: t("studentLogin.title"),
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
    </Card>
  );
}
