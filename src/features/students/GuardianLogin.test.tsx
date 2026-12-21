import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import type { GuardianLink } from "@/lib/api/types";
import { renderPage } from "@/test/render";
import { api, server } from "@/test/server";

import { GuardianLogin } from "./GuardianLogin";

const link = {
  id: 4,
  guardian: { id: 9, full_name: "Fatou Diallo" },
  relationship: "mother",
  is_primary: true,
  is_financial_contact: false,
  login: null,
} as unknown as GuardianLink;
const login = { username: "fatou.diallo", is_active: true, last_login: null, must_change_password: true, staff_account: false };
const show = (value: GuardianLink) => renderPage(<GuardianLogin studentId={31} link={value} canGive />);

describe("GuardianLogin", () => {
  it("gives a username and a password, shown once", async () => {
    server.use(
      http.post(api("/students/31/guardians/4/login/"), () =>
        HttpResponse.json({
          guardian: 9,
          full_name: "Fatou Diallo",
          username: "fatou.diallo",
          temporary_password: "Temp-1234",
          existing_account: false,
        }),
      ),
    );
    show(link);
    await userEvent.click(screen.getByRole("button", { name: "Give a sign-in to Fatou Diallo" }));
    expect(await screen.findByText("Temp-1234")).toBeInTheDocument();
  });

  it("asks before suspending", async () => {
    let suspended = false;
    server.use(
      http.delete(api("/students/31/guardians/4/login/"), () => {
        suspended = true;
        return HttpResponse.json({ ...link, login: { ...login, is_active: false } });
      }),
    );
    show({ ...link, login });
    await userEvent.click(screen.getByRole("button", { name: "Suspend" }));
    expect(suspended).toBe(false);
    await userEvent.click(await screen.findByRole("button", { name: "Suspend" }));
    await expect.poll(() => suspended).toBe(true);
  });

  it("never offers a new password for a staff account", () => {
    show({ ...link, login: { ...login, username: "fatou@test.local", staff_account: true } });
    expect(screen.getByText(/uses their staff account/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New password" })).not.toBeInTheDocument();
  });
});
