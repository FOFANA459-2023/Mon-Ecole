import { useTranslation } from "react-i18next";

import { useFormatDateTime } from "@/features/cash/api";
import type { Student } from "@/lib/api/types";

/** When a student last opened their space: what their teachers may know of their sign-in. */
export function useLastSignIn() {
  const { t } = useTranslation();
  const { dateTime } = useFormatDateTime();
  return ({ has_login, last_login }: NonNullable<Student["activity"]>): string =>
    last_login ? dateTime(last_login) : t(has_login ? "common.never" : "students.noSignIn");
}
