import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { studentAuth } from "@/test/learning";
import { renderPage } from "@/test/render";

import { BottomBar } from "./BottomBar";

const names = () => within(screen.getByRole("navigation")).getAllByRole("link").map((a) => a.textContent ?? "");

describe("BottomBar", () => {
  it("gives a student their four daily pages", () => {
    renderPage(<BottomBar onOpenMenu={() => {}} />, { auth: studentAuth() });
    expect(names()).toEqual(["Home", "Courses", "Homework", "Mail"]);
  });

  it("gives a teacher the register and the marks", () => {
    renderPage(<BottomBar onOpenMenu={() => {}} />, {
      permissions: ["learning.manage", "learning.view", "attendance.view", "grades.view", "classes.view", "students.view"],
    });
    expect(names()).toEqual(expect.arrayContaining(["Home", "Attendance", "Marks"]));
    expect(names()).toHaveLength(4);
  });

  it("never shows a page the person may not open, and opens the full menu", async () => {
    const open = vi.fn();
    renderPage(<BottomBar onOpenMenu={open} />, { permissions: ["finance.view", "dashboard.view"] });
    expect(names().join(" ")).not.toMatch(/Students|Attendance|Marks/);
    await userEvent.click(screen.getByRole("button", { name: /Menu/ }));
    expect(open).toHaveBeenCalled();
  });
});
