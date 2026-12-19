import { useAuth, useIsStudent } from "@/lib/auth/context";

import { NAV_ITEMS, type NavItem } from "../nav";

/** The pages this person may open, in menu order. */
export function useNavItems(): NavItem[] {
  const { canAny, membership } = useAuth();
  const student = useIsStudent();
  // Without a school selected (the owner before the first school), only the platform link applies.
  if (!membership) return [];
  return NAV_ITEMS.filter(
    (item) => (item.anyOf.length === 0 || canAny(item.anyOf)) && (!item.only || (item.only === "student") === student),
  );
}
