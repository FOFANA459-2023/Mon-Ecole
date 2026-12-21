import { useQuery } from "@tanstack/react-query";

import { useSchoolId } from "@/features/academics/api";
import { api } from "@/lib/api/client";
import type { Child, ChildAttendance, ChildHomework, MyResults, StudentCard } from "@/lib/api/types";

export const FAMILY_KEY = "family";

/** The signed-in parent's children. */
export function useChildren(enabled = true) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [FAMILY_KEY, schoolId, "children"],
    queryFn: ({ signal }) => api.get<Child[]>("/children/", undefined, signal),
    enabled: enabled && schoolId !== null,
  });
}

function useChildPage<T>(childId: number, page: "attendance" | "results" | "homework") {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [FAMILY_KEY, schoolId, childId, page],
    queryFn: ({ signal }) => api.get<T>(`/children/${childId}/${page}/`, undefined, signal),
    enabled: schoolId !== null,
  });
}

export const useChildAttendance = (childId: number) => useChildPage<ChildAttendance>(childId, "attendance");
export const useChildResults = (childId: number) => useChildPage<MyResults>(childId, "results");
export const useChildHomework = (childId: number) => useChildPage<ChildHomework[]>(childId, "homework");

/** The signed-in student's ID card. */
export function useMyCard() {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [FAMILY_KEY, schoolId, "my-card"],
    queryFn: ({ signal }) => api.get<StudentCard>("/my-card/", undefined, signal),
    enabled: schoolId !== null,
  });
}
