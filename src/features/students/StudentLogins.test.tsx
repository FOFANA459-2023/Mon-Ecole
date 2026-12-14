import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import type { Student } from "@/lib/api/types";
import { renderPage } from "@/test/render";
import { api, server } from "@/test/server";

import { ClassLoginsDialog } from "./ClassLoginsDialog";
import { StudentLoginCard } from "./StudentLoginCard";

const login = (student: number, full_name: string) => ({
  student,
  full_name,
  username: `eleve.${student}`,
  temporary_password: `provisoire-${student}`,
});

describe("ClassLoginsDialog", () => {
  it("goes on until every student of the class has a sign-in, then offers the list to print", async () => {
    const steps = [
      { logins: [login(1, "Awa Bah")], remaining: 1 },
      { logins: [login(2, "Binta Barry")], remaining: 0 },
    ];
    server.use(http.post(api("/students/class-logins/"), () => HttpResponse.json(steps.shift())));
    renderPage(<ClassLoginsDialog classId={1} className="7ème A" onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Create the sign-ins" }));
    expect(await screen.findByText("provisoire-2")).toBeInTheDocument();
    expect(screen.getByText("provisoire-1")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Print" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create the sign-ins" })).not.toBeInTheDocument();
  });
});

describe("StudentLoginCard", () => {
  const student = { id: 3, full_name: "Awa Bah", status: "active", login: null } as unknown as Student;

  it("gives a sign-in and shows its password once", async () => {
    server.use(http.post(api("/students/3/login/"), () => HttpResponse.json(login(3, "Awa Bah"))));
    renderPage(<StudentLoginCard student={student} />);
    await userEvent.click(screen.getByRole("button", { name: "Give a sign-in" }));
    expect(await screen.findByText("provisoire-3")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Close" })[0]);
    await waitFor(() => expect(screen.queryByText("provisoire-3")).not.toBeInTheDocument());
  });

  it("asks before replacing a password", async () => {
    const reset = vi.fn();
    server.use(
      http.post(api("/students/3/login/"), () => {
        reset();
        return HttpResponse.json(login(3, "Awa Bah"));
      }),
    );
    const known = { ...student, login: { username: "eleve.3", is_active: true, last_login: null } } as Student;
    renderPage(<StudentLoginCard student={known} />);
    await userEvent.click(screen.getByRole("button", { name: "New password" }));
    expect(await screen.findByText(/The old one stops working/)).toBeInTheDocument();
    expect(reset).not.toHaveBeenCalled();
  });
});
