import { GraduationCap } from "lucide-react";

import { useChildren } from "@/features/family/api";
import { useAuth, useIsParent, useIsParentOnly, useIsStudent } from "@/lib/auth/context";

import { NAV_ITEMS, type NavItem } from "../nav";

/** A page of the menu: one of the platform's, or one of the parent's children under their first name. */
export type MenuItem = Omit<NavItem, "key"> & { key: NavItem["key"] | `child-${number}`; label?: string };

/** The pages this person may open, in menu order. */
export function useNavItems(): MenuItem[] {
  const { canAny, membership } = useAuth();
  const student = useIsStudent();
  const parent = useIsParent();
  const parentOnly = useIsParentOnly();
  const children = useChildren(parentOnly).data;
  // Without a school selected (the owner before the first school), only the platform link applies.
  if (!membership) return [];
  const meant = (item: NavItem) => {
    if (item.only === "parent") return parent && !parentOnly;
    return !item.only || (item.only === "student") === student;
  };
  const pages: MenuItem[] = NAV_ITEMS.filter(
    (item) => (item.anyOf.length === 0 || canAny(item.anyOf)) && meant(item),
  );
  if (!parentOnly) return pages;
  return [
    ...pages,
    ...(children ?? []).map((child) => ({
      key: `child-${child.id}` as const,
      label: child.first_name,
      group: "overview" as const,
      tone: "green" as const,
      to: `/my-children/${child.id}`,
      icon: GraduationCap,
      anyOf: [],
    })),
  ];
}
