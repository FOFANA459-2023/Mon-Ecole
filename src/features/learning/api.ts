import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";

import { useCurrentYear, useSchoolId } from "@/features/academics/api";
import { api, type Paginated, type Query } from "@/lib/api/client";
import type {
  AgendaItem,
  Course,
  CourseDetail,
  Homework,
  MyResults,
  SubmissionRow,
  Topic,
  TopicDetail,
} from "@/lib/api/types";
import { useIsStudent } from "@/lib/auth/context";

/** Every query key here starts with "learning", so one invalidation refreshes cards, lists and calendar. */
export const LEARNING_KEY = "learning";

export function useRefreshLearning() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [LEARNING_KEY] });
}

/** Staff follow the school year picked in the top bar; a student only has the current one. */
function useYearParam(): { year: number | undefined; ready: boolean } {
  const student = useIsStudent();
  const year = useCurrentYear()?.id;
  return student ? { year: undefined, ready: true } : { year, ready: year !== undefined };
}

export function useCourses(enabled = true) {
  const schoolId = useSchoolId();
  const { year, ready } = useYearParam();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "courses", year],
    queryFn: ({ signal }) => api.get<Course[]>("/courses/", { academic_year: year }, signal),
    enabled: schoolId !== null && ready && enabled,
  });
}

export function useCourse(id: number) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "course", id],
    queryFn: ({ signal }) => api.get<CourseDetail>(`/courses/${id}/`, undefined, signal),
    enabled: schoolId !== null,
  });
}

export function useHomeworkList(params: Query, enabled = true) {
  const schoolId = useSchoolId();
  const { year, ready } = useYearParam();
  const query = { academic_year: year, ...params };
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "homework", query],
    queryFn: ({ signal }) => api.get<Paginated<Homework>>("/homework/", query, signal),
    enabled: schoolId !== null && ready && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useHomework(id: number) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "homework-item", id],
    queryFn: ({ signal }) => api.get<Homework>(`/homework/${id}/`, undefined, signal),
    enabled: schoolId !== null,
  });
}

export function useSubmissions(homeworkId: number, enabled: boolean) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "submissions", homeworkId],
    queryFn: ({ signal }) => api.get<SubmissionRow[]>(`/homework/${homeworkId}/submissions/`, undefined, signal),
    enabled: schoolId !== null && enabled,
  });
}

export function useTopics(params: Query, enabled = true) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "topics", params],
    queryFn: ({ signal }) => api.get<Paginated<Topic>>("/forum/", params, signal),
    enabled: schoolId !== null && enabled,
    placeholderData: keepPreviousData,
  });
}

export function useTopic(id: number) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "topic", id],
    queryFn: ({ signal }) => api.get<TopicDetail>(`/forum/${id}/`, undefined, signal),
    enabled: schoolId !== null,
  });
}

export function useAgenda(dateFrom: string, dateTo: string) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "agenda", dateFrom, dateTo],
    queryFn: ({ signal }) => api.get<AgendaItem[]>("/agenda/", { date_from: dateFrom, date_to: dateTo }, signal),
    enabled: schoolId !== null,
    placeholderData: keepPreviousData,
  });
}

export function useMyResults() {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [LEARNING_KEY, schoolId, "my-results"],
    queryFn: ({ signal }) => api.get<MyResults>("/my-results/", undefined, signal),
    enabled: schoolId !== null,
  });
}
