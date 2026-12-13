import { screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { studentAuth } from "@/test/learning";
import { renderPage } from "@/test/render";
import { api, server } from "@/test/server";

import { SidebarContent } from "./Sidebar";

const menu = () => within(screen.getByRole("navigation")).getAllByRole("link").map((a) => a.textContent ?? "");

describe("Sidebar", () => {
  it("shows a teacher only the modules they may use", () => {
    renderPage(<SidebarContent />, {
      permissions: ["dashboard.view", "classes.view", "subjects.view", "students.view", "attendance.view", "grades.view"],
    });
    const items = menu().join(" | ");
    expect(items).toMatch(/Dashboard/);
    expect(items).toMatch(/Students/);
    expect(items).toMatch(/Classes/);
    expect(items).not.toMatch(/Enrolments/);
    expect(items).not.toMatch(/Finance/);
    expect(items).not.toMatch(/Settings/);
  });

  it("gives a student their own spaces only, with the unread mail", async () => {
    server.use(http.get(api("/messages/unread-count/"), () => HttpResponse.json({ unread: 2 })));
    renderPage(<SidebarContent />, { auth: studentAuth() });
    expect(await screen.findByText("2")).toBeInTheDocument();
    const items = menu().join(" | ");
    for (const name of ["Dashboard", "Messages", "Courses", "Homework", "Forum", "Calendar", "My results"])
      expect(items).toContain(name);
    expect(items).not.toMatch(/Students|Classes|Assessments|Finance|Settings/);
  });

  it("shows settings to user administrators", () => {
    renderPage(<SidebarContent />, { permissions: ["users.manage"] });
    expect(menu().join(" | ")).toMatch(/Settings/);
  });
});
