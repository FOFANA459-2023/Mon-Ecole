import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { useSchoolId } from "@/features/academics/api";
import { api, type Paginated, type Query } from "@/lib/api/client";
import type { AudienceKind, AudienceOption, Message, MessageDetail, Person } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/context";

/** Every mailbox query key starts with "mail", so one invalidation refreshes lists and the unread count. */
export const MAIL_KEY = "mail";

export function useUnreadMail() {
  const schoolId = useSchoolId();
  const { can } = useAuth();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "unread"],
    queryFn: ({ signal }) => api.get<{ unread: number }>("/messages/unread-count/", undefined, signal),
    enabled: schoolId !== null && can("messages.send"),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}

export function useMessages(params: Query) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "list", params],
    queryFn: ({ signal }) => api.get<Paginated<Message>>("/messages/", params, signal),
    enabled: schoolId !== null,
    placeholderData: keepPreviousData,
  });
}

export function useConversation(id: number | null) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "conversation", id],
    queryFn: ({ signal }) => api.get<MessageDetail>(`/messages/${id}/`, undefined, signal),
    enabled: schoolId !== null && id !== null,
  });
}

/** The groups one may write to; the server decides, and refuses anything else. */
export function useAudiences() {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "audiences"],
    queryFn: ({ signal }) => api.get<AudienceOption[]>("/messages/audiences/", undefined, signal),
    enabled: schoolId !== null,
    staleTime: 60_000,
  });
}

export function usePeople(params: { q?: string; ids?: string }, enabled: boolean) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "people", params],
    queryFn: ({ signal }) => api.get<Person[]>("/messages/people/", params, signal),
    enabled: schoolId !== null && enabled,
    placeholderData: keepPreviousData,
  });
}

export type Recipient = { kind: AudienceKind; id: number | null; label: string };

/** "All students", "Class 7ème A", "Awa Diallo". A student's "my teachers" reads "their teachers" to others. */
export function useAudienceLabel() {
  const { t } = useTranslation();
  return (audience: { kind: AudienceKind; label: string }, mine = true) =>
    audience.kind === "user"
      ? audience.label
      : audience.kind === "class"
        ? t("messages.groups.class", { name: audience.label })
        : audience.kind === "my_teachers" && !mine
          ? t("messages.groups.their_teachers")
          : t(`messages.groups.${audience.kind}`);
}
