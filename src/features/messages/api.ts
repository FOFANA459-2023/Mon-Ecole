import { keepPreviousData, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { useSchoolId } from "@/features/academics/api";
import { api, type Paginated, type Query } from "@/lib/api/client";
import type { AudienceKind, AudienceOption, Draft, MailAction, Message, MessageDetail, Person } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/context";
import { errorMessage } from "@/lib/forms";

/** Every mailbox query key starts with "mail", so one invalidation refreshes lists and the unread count. */
export const MAIL_KEY = "mail";

/**
 * Reads the mailbox again after a change. A folder still on its first load is asked again too: the
 * query library would otherwise keep that answer, which may have been read before the change.
 */
export async function refreshMail(queryClient: QueryClient) {
  await queryClient.cancelQueries({ queryKey: [MAIL_KEY] });
  await queryClient.invalidateQueries({ queryKey: [MAIL_KEY] });
}

export const BOXES = ["inbox", "flagged", "drafts", "sent", "archive", "deleted"] as const;
export type Box = (typeof BOXES)[number];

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

/** What the folders show beside their name. */
export function useFolderCounts() {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "folders"],
    queryFn: ({ signal }) => api.get<{ unread: number; drafts: number }>("/messages/folders/", undefined, signal),
    enabled: schoolId !== null,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}

export function useMessages(params: Query, enabled = true) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "list", params],
    queryFn: ({ signal }) => api.get<Paginated<Message>>("/messages/", params, signal),
    enabled: schoolId !== null && enabled,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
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

export function useDrafts(enabled: boolean) {
  const schoolId = useSchoolId();
  return useQuery({
    queryKey: [MAIL_KEY, schoolId, "drafts"],
    queryFn: ({ signal }) => api.get<Paginated<Draft>>("/messages/drafts/", { page_size: 100 }, signal),
    enabled: schoolId !== null && enabled,
    refetchOnMount: "always",
  });
}

/** Read, flag, archive, delete… one or several messages of one's own mailbox. */
export function useMailAction() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  return async (action: MailAction, ids: number[]): Promise<boolean> => {
    try {
      await api.post("/messages/actions/", { action, ids });
      await refreshMail(queryClient);
      return true;
    } catch (error) {
      toast.error(errorMessage(error, t));
      return false;
    }
  };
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

export const asRecipients = (list: { kind: AudienceKind; id?: number | null; label: string }[]): Recipient[] =>
  list.map(({ kind, id, label }) => ({ kind, id: id ?? null, label }));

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
