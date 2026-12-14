import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useSchoolId } from "@/features/academics/api";
import { api, type Paginated, type Query } from "@/lib/api/client";
import type { SignIn, SignInClass } from "@/lib/api/types";

export const SIGN_INS_KEY = "sign-ins";

export function useSignIns(params: Query) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [SIGN_INS_KEY, schoolId, "list", params],
    queryFn: ({ signal }) => api.get<Paginated<SignIn>>("/sign-ins/", params, signal),
    enabled: schoolId !== null,
    placeholderData: keepPreviousData,
  });
}

export function useSignInClasses() {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [SIGN_INS_KEY, schoolId, "classes"],
    queryFn: ({ signal }) => api.get<SignInClass[]>("/sign-ins/classes/", undefined, signal),
    enabled: schoolId !== null,
  });
}
