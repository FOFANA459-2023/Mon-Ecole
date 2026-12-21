import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Printer, Users } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { EmptyState, Pagination, QueryError, Spinner } from "@/components/common";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PersonAvatar, SearchInput } from "@/components/display";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFormatDateTime } from "@/features/cash/api";
import { ClassLoginsDialog } from "@/features/students/ClassLoginsDialog";
import { printLogins } from "@/features/students/printLogins";
import { api } from "@/lib/api/client";
import type { NewPassword, SignIn, SignInClass } from "@/lib/api/types";
import { errorMessage } from "@/lib/forms";
import { roleName } from "@/lib/roles";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { cn } from "@/lib/utils";

import { SIGN_INS_KEY, useSignInClasses, useSignIns } from "./api";

const PAGE_SIZE = 25;
const TONES: Record<SignIn["status"], string> = {
  active: "bg-success/15 text-success",
  temporary: "bg-accent text-accent-foreground",
  unconfirmed: "bg-accent text-accent-foreground",
  expired: "bg-destructive/10 text-destructive",
  suspended: "bg-muted text-muted-foreground",
};

/** The new temporary password, shown once, to read out or print. */
function NewPasswordDialog({ made, onClose }: { made: NewPassword; onClose: () => void }) {
  const { t } = useTranslation();
  const print = () =>
    printLogins(
      [{ full_name: made.name, username: made.login, temporary_password: made.temporary_password }],
      {
        title: t("signIns.title"),
        address: t("studentLogin.address"),
        username: t("signIns.login"),
        password: t("studentLogin.password"),
        note: t("signIns.slipNote"),
      },
    );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t("signIns.readyTitle", { name: made.name })}</DialogTitle>
          <DialogDescription>{t("signIns.readyHint")}</DialogDescription>
        </DialogHeader>
        <dl className="bg-muted/60 grid gap-3 rounded-lg border p-4">
          <div>
            <dt className="text-muted-foreground text-xs">{t("signIns.login")}</dt>
            <dd className="font-mono break-all">{made.login}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">{t("studentLogin.password")}</dt>
            <dd className="font-mono text-xl font-semibold tracking-wide select-all">{made.temporary_password}</dd>
          </div>
        </dl>
        <DialogFooter>
          <Button variant="outline" onClick={print}>
            <Printer /> {t("common.print")}
          </Button>
          <Button onClick={onClose}>{t("common.close")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ClassesWithoutSignIns({ onChoose }: { onChoose: (item: SignInClass) => void }) {
  const { t } = useTranslation();
  const waiting = (useSignInClasses().data ?? []).filter((c) => c.missing > 0);
  if (waiting.length === 0) return null;
  return (
    <Card className="mb-4 gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-base">{t("signIns.classesTitle")}</CardTitle>
        <CardDescription>{t("signIns.classesHint")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2 px-4">
        {waiting.map((c) => (
          <Button key={c.id} variant="outline" size="sm" onClick={() => onChoose(c)}>
            <Users /> {c.name}
            <span className="text-muted-foreground font-normal">
              {t("signIns.missing", { count: c.missing, total: c.students })}
            </span>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}

/** Everyone who can sign in to the school, and a new password for those who cannot any more. */
export function SignInDesk() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { dateTime } = useFormatDateTime();
  const [who, setWho] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [asking, setAsking] = useState<SignIn | null>(null);
  const [made, setMade] = useState<NewPassword | null>(null);
  const [signingUp, setSigningUp] = useState<SignInClass | null>(null);
  const query = useDebouncedValue(search.trim());
  const people = useSignIns({
    page,
    page_size: PAGE_SIZE,
    search: query || undefined,
    who: who === "all" ? undefined : who,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: [SIGN_INS_KEY] });

  const give = async (person: SignIn) => {
    try {
      setMade(await api.post<NewPassword>(`/sign-ins/${person.id}/new-password/`));
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error, t));
    }
  };

  return (
    <>
      <ClassesWithoutSignIns onChoose={setSigningUp} />
      <Tabs
        value={who}
        onValueChange={(value) => {
          setWho(value);
          setPage(1);
        }}
        className="gap-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <TabsList>
            <TabsTrigger value="all">{t("common.all")}</TabsTrigger>
            <TabsTrigger value="students">{t("signIns.students")}</TabsTrigger>
            <TabsTrigger value="parents">{t("signIns.parents")}</TabsTrigger>
            <TabsTrigger value="staff">{t("signIns.staff")}</TabsTrigger>
          </TabsList>
          <div className="flex-1">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder={t("signIns.search")}
            />
          </div>
        </div>
        <TabsContent value={who}>
          <Card className="gap-0 overflow-hidden py-0">
            {people.isError ? (
              <div className="p-4">
                <QueryError error={people.error} onRetry={() => void people.refetch()} />
              </div>
            ) : people.isPending ? (
              <Spinner className="mx-auto my-10 size-6" />
            ) : people.data.results.length === 0 ? (
              <EmptyState icon={<KeyRound className="size-7" />} title={t("signIns.none")} />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("common.name")}</TableHead>
                      <TableHead className="hidden md:table-cell">{t("signIns.login")}</TableHead>
                      <TableHead className="hidden sm:table-cell">{t("common.status")}</TableHead>
                      <TableHead className="hidden lg:table-cell">{t("settings.users.lastLogin")}</TableHead>
                      <TableHead>
                        <span className="sr-only">{t("common.actions")}</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {people.data.results.map((person) => (
                      <TableRow key={person.id}>
                        <TableCell className="whitespace-normal">
                          <div className="flex items-center gap-3">
                            <PersonAvatar name={person.name} className="size-8" />
                            <div className="min-w-0">
                              <p className="font-medium">{person.name}</p>
                              <p className="text-muted-foreground text-xs">
                                {person.is_student
                                  ? [t("people.roles.student"), person.class_name].filter(Boolean).join(" · ")
                                  : person.roles.map((role) => roleName(role, t)).join(", ")}
                              </p>
                              {/* The columns that do not fit on a small screen. */}
                              <p className="font-mono text-xs !whitespace-normal break-all md:hidden">{person.login}</p>
                              {person.status !== "active" && (
                                <p className="text-muted-foreground text-xs sm:hidden">
                                  {t(`signIns.status.${person.status}`)}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden font-mono text-sm md:table-cell">{person.login}</TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="outline" className={cn("border-transparent", TONES[person.status])}>
                            {t(`signIns.status.${person.status}`)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground hidden text-sm lg:table-cell">
                          {person.last_login ? dateTime(person.last_login) : t("common.never")}
                        </TableCell>
                        <TableCell className="text-right whitespace-normal">
                          {person.blocked ? (
                            <span className="text-muted-foreground text-xs">{t(`signIns.blocked.${person.blocked}`)}</span>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              aria-label={t("signIns.newPasswordFor", { name: person.name })}
                              onClick={() => setAsking(person)}
                            >
                              <KeyRound /> <span className="hidden sm:inline">{t("studentLogin.newPassword")}</span>
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Pagination page={page} pageSize={PAGE_SIZE} count={people.data.count} onPageChange={setPage} />
              </>
            )}
          </Card>
        </TabsContent>
      </Tabs>
      {asking && (
        <ConfirmDialog
          open
          onOpenChange={(open) => !open && setAsking(null)}
          title={t("signIns.confirmTitle", { name: asking.name })}
          description={t("signIns.confirmHint")}
          confirmLabel={t("studentLogin.newPassword")}
          onConfirm={() => give(asking)}
        />
      )}
      {made && <NewPasswordDialog made={made} onClose={() => setMade(null)} />}
      {signingUp && (
        <ClassLoginsDialog
          classId={signingUp.id}
          className={signingUp.name}
          endpoint="/sign-ins/class-logins/"
          onClose={() => {
            setSigningUp(null);
            void refresh();
          }}
        />
      )}
    </>
  );
}
