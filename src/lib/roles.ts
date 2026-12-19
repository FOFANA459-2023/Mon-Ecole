import type { TFunction } from "i18next";

/** The roles every school starts with, as the API names them. */
const BUILT_IN: Record<string, string> = {
  "School Director / Principal": "director",
  "Administrative Staff": "admin_staff",
  Accountant: "accountant",
  Teacher: "teacher",
  "IT Staff": "it_staff",
  Student: "student",
  "Parent / Guardian": "parent",
  "Platform administrator": "platform_admin",
};

/** A built-in role read in the person's language. A role the school made or renamed keeps the school's name. */
export function roleName(name: string, t: TFunction): string {
  const key = BUILT_IN[name];
  return key ? t(`roleNames.${key}`) : name;
}
