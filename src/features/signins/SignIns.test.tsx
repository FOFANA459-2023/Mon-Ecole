import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { SidebarContent } from "@/app/layout/Sidebar";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import type { SignIn } from "@/lib/api/types";
import { renderPage } from "@/test/render";
import { api, page, server } from "@/test/server";

const IT = ["messages.send", "users.support"];
const person = (extra: Partial<SignIn>): SignIn => ({
  id: 1,
  name: "Awa Bah",
  is_student: true,
  roles: ["Student"],
  class_name: "Grade 7A",
  login: "awa.bah",
  status: "active",
  last_login: "2026-12-10T08:00:00Z",
  blocked: "",
  ...extra,
});

describe("The IT staff", () => {
  it("only have the sign-ins and their mail in the menu", async () => {
    server.use(http.get(api("/messages/unread-count/"), () => HttpResponse.json({ unread: 0 })));
    renderPage(<SidebarContent />, { permissions: IT });
    const links = within(screen.getByRole("navigation")).getAllByRole("link").map((a) => a.textContent);
    expect(links).toEqual(["Dashboard", "Messages", "Sign-ins"]);
  });

  it("give a new password from their dashboard, but never to the Director", async () => {
    const reset = vi.fn();
    server.use(
      http.get(api("/sign-ins/classes/"), () => HttpResponse.json([])),
      http.get(api("/sign-ins/"), () =>
        HttpResponse.json(
          page([person({}), person({ id: 2, name: "Grace Tubman", is_student: false, roles: ["School Director / Principal"], blocked: "director" })]),
        ),
      ),
      http.post(api("/sign-ins/1/new-password/"), () => {
        reset();
        return HttpResponse.json({ name: "Awa Bah", login: "awa.bah", temporary_password: "provisoire-1" });
      }),
    );
    renderPage(<DashboardPage />, { permissions: IT });
    const director = (await screen.findByText("Grace Tubman")).closest("tr")!;
    expect(within(director).queryByRole("button")).not.toBeInTheDocument();
    expect(within(director).getByText("Only the platform administrator")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "New password for Awa Bah" }));
    const confirm = await screen.findByRole("dialog");
    expect(reset).not.toHaveBeenCalled();
    await userEvent.click(within(confirm).getByRole("button", { name: "New password" }));
    expect(await screen.findByText("provisoire-1")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Close" })[0]);
    await waitFor(() => expect(screen.queryByText("provisoire-1")).not.toBeInTheDocument());
  });

  it("create the missing sign-ins of a class through their own route", async () => {
    let body: unknown = null;
    server.use(
      http.get(api("/sign-ins/"), () => HttpResponse.json(page([]))),
      http.get(api("/sign-ins/classes/"), () =>
        HttpResponse.json([
          { id: 4, name: "Grade 7A", students: 22, missing: 3 },
          { id: 5, name: "Grade 8A", students: 20, missing: 0 },
        ]),
      ),
      http.post(api("/sign-ins/class-logins/"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ logins: [], remaining: 0 });
      }),
    );
    renderPage(<DashboardPage />, { permissions: IT });
    await userEvent.click(await screen.findByRole("button", { name: /Grade 7A/ }));
    expect(screen.queryByRole("button", { name: /Grade 8A/ })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: "Create the sign-ins" }));
    await waitFor(() => expect(body).toEqual({ class_group: 4 }));
  });
});
