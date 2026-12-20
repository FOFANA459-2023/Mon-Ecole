import { useTranslation } from "react-i18next";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import type { LoginSlip } from "./printLogins";

/** New sign-ins with their temporary passwords: the only time they can be read. */
export function LoginTable({ logins }: { logins: LoginSlip[] }) {
  const { t } = useTranslation();
  return (
    <div className="max-h-[50svh] overflow-y-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("common.name")}</TableHead>
            <TableHead>{t("studentLogin.username")}</TableHead>
            <TableHead>{t("studentLogin.password")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logins.map((login) => (
            <TableRow key={login.username}>
              <TableCell className="whitespace-normal">{login.full_name}</TableCell>
              <TableCell className="font-mono">{login.username}</TableCell>
              <TableCell className="font-mono font-semibold">{login.temporary_password}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
