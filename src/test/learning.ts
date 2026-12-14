import type { Course, Homework, Person, Topic, TopicDetail } from "@/lib/api/types";

import { authValue, makeUser } from "./auth";

/** The signed-in value of a student: a fixed role with two permissions. */
export function studentAuth() {
  const permissions = ["learning.view", "messages.send"];
  const user = makeUser(permissions, { username: "awa.toure", email: "" });
  user.memberships[0].roles = [{ id: 9, key: "student", name: "Student" }];
  return authValue(user);
}

/** The fields of a posted form, as plain text. */
export function formFields(body: unknown): Record<string, string> {
  return Object.fromEntries([...(body as FormData).entries()].map(([key, value]) => [key, String(value)]));
}

export const teacher: Person = { id: 5, name: "Mariama Condé", role: "teacher", detail: "" };
export const classmate: Person = { id: 8, name: "Thierno Kouyaté", role: "student", detail: "7ème A" };

export const course: Course = {
  id: 2,
  subject_name: "Français",
  subject_code: "FR",
  class_group: 1,
  class_name: "7ème A",
  level_name: "7ème année",
  coefficient: "4.00",
  weekly_hours: null,
  teacher_name: "Mariama Condé",
  teacher_user: 5,
  students: 22,
  homework_this_week: 1,
  next_homework: { id: 1, title: "Exercices 4 à 9", due_at: "2026-12-15T18:00:00Z" },
  next_exam: null,
  unanswered: 1,
  mark: "12.00",
  mark_term: "Trimestre 1",
  mark_out_of: "20.00",
  marks: [],
  can_manage: false,
};

export const homework: Homework = {
  id: 1,
  class_subject: 2,
  subject_name: "Français",
  class_name: "7ème A",
  teacher_name: "Mariama Condé",
  title: "Exercices 4 à 9",
  instructions: "Avec toutes les étapes.",
  due_at: "2026-12-15T18:00:00Z",
  online: true,
  attachment_name: "",
  can_manage: false,
  status: "todo",
  submission: null,
  handed_in: null,
  reviewed: null,
  expected: null,
  created_at: "2026-12-10T08:00:00Z",
};

export const topic: Topic = {
  id: 1,
  class_subject: 2,
  subject_name: "Français",
  class_name: "7ème A",
  title: "Je ne comprends pas l'exercice 6",
  body: "Faut-il réduire ?",
  author: classmate,
  pinned: false,
  closed: false,
  replies_count: 1,
  answered: false,
  can_moderate: false,
  is_mine: false,
  last_activity_at: "2026-12-12T08:00:00Z",
  created_at: "2026-12-11T08:00:00Z",
};

export const topicDetail: TopicDetail = {
  ...topic,
  replies: [
    { id: 3, author: teacher, body: "Oui, c'est la première étape.", is_answer: false, created_at: "2026-12-12T08:00:00Z", can_delete: false },
  ],
};
