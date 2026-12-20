import type { Child } from "@/lib/api/types";

import { authValue, makeUser } from "./auth";

const PARENT = { id: 12, key: "parent", name: "Parent / Guardian" };

/** The signed-in value of a parent: no permission at all. With `job`, a teacher who also has children here. */
export function parentAuth({ job = false } = {}) {
  const user = makeUser(job ? ["learning.view", "classes.view"] : [], job ? {} : { username: "fatou.diallo", email: "" });
  user.memberships[0].roles = job ? [{ id: 1, key: "teacher", name: "Teacher" }, PARENT] : [PARENT];
  return authValue(user);
}

export const child: Child = {
  id: 31,
  full_name: "Awa Diallo",
  first_name: "Awa",
  relationship: "mother",
  level_name: "7ème année",
  absent: 2,
  late: 1,
  excused: 0,
  homework_due: 1,
  homework_late: 2,
  latest: { term_name: "Trimestre 1", average: "14.50", out_of: "20.00", mention: "Bien" },
  card: {
    full_name: "Awa Diallo",
    student_number: "ALP-2026-0007",
    class_name: "7ème A",
    academic_year_name: "2026-2027",
    date_of_birth: "2013-05-04",
    photo_url: null,
  },
};

export const sister: Child = {
  ...child,
  id: 32,
  full_name: "Mimi Diallo",
  first_name: "Mimi",
  absent: 0,
  late: 0,
  homework_due: 0,
  homework_late: 0,
  latest: null,
  card: { ...child.card, full_name: "Mimi Diallo", student_number: "ALP-2026-0008" },
};
