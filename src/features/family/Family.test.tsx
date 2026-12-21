import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";

import { BottomBar } from "@/app/layout/BottomBar";
import { SidebarContent } from "@/app/layout/Sidebar";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { child, parentAuth, sister } from "@/test/family";
import { studentAuth } from "@/test/learning";
import { renderPage } from "@/test/render";
import { api, page, server } from "@/test/server";

import { ChildPage } from "./ChildPage";
import { MyCardPage } from "./MyCardPage";

const at = (path: string) => ({ auth: parentAuth(), path, pattern: "/my-children/:id" });
const links = () => within(screen.getByRole("navigation")).getAllByRole("link").map((a) => a.textContent);

beforeEach(() => {
  server.use(
    http.get(api("/children/"), () => HttpResponse.json([child, sister])),
    http.get(api("/announcements/"), () => HttpResponse.json(page([]))),
  );
});

describe("A parent's home", () => {
  it("has a card per child: absences, last average and homework", async () => {
    renderPage(<DashboardPage />, { auth: parentAuth() });
    const awa = (await screen.findByRole("heading", { name: "Awa Diallo" })).closest("[data-slot=card]") as HTMLElement;
    expect(within(awa).getByText("2 absent · 1 late")).toBeInTheDocument();
    expect(within(awa).getByRole("link", { name: /Trimestre 1.*14.5.*20.*Bien/ })).toHaveAttribute(
      "href",
      "/my-children/31?tab=results",
    );
    expect(within(awa).getByRole("link", { name: /Homework.*1 to do.*2 late/ })).toBeInTheDocument();
    const mimi = screen.getByRole("heading", { name: "Mimi Diallo" }).closest("[data-slot=card]") as HTMLElement;
    expect(within(mimi).getByText("No absence or lateness")).toBeInTheDocument();
    expect(within(mimi).getByText("Nothing published yet")).toBeInTheDocument();
  });

  it("says who to ask when no child is linked", async () => {
    server.use(http.get(api("/children/"), () => HttpResponse.json([])));
    renderPage(<DashboardPage />, { auth: parentAuth() });
    expect(await screen.findByText("No child to show")).toBeInTheDocument();
  });
});

describe("The menu", () => {
  it("lists a parent's children and nothing of the school", async () => {
    renderPage(<SidebarContent />, { auth: parentAuth() });
    await screen.findByRole("link", { name: "Mimi" });
    expect(links()).toEqual(["Dashboard", "Awa", "Mimi"]);
  });

  it("keeps the children under the thumb on a phone", async () => {
    renderPage(<BottomBar onOpenMenu={() => {}} />, { auth: parentAuth() });
    expect(await screen.findByRole("link", { name: "Awa" })).toHaveAttribute("href", "/my-children/31");
  });

  it("adds one page for a teacher who has children here", () => {
    renderPage(<SidebarContent />, { auth: parentAuth({ job: true }) });
    expect(links()).toEqual(expect.arrayContaining(["My children", "Classes", "Courses"]));
    expect(links()).not.toContain("Awa");
  });
});

describe("A child's page", () => {
  it("shows the attendance, then the results without links to the courses", async () => {
    server.use(
      http.get(api("/children/31/attendance/"), () =>
        HttpResponse.json({
          present: 40,
          absent: 2,
          late: 1,
          excused: 0,
          days: 43,
          events: [{ date: "2026-12-08", class_name: "7ème A", status: "late", minutes_late: 20 }],
        }),
      ),
      http.get(api("/children/31/results/"), () =>
        HttpResponse.json({
          results: {
            enrollment: 1,
            class_group: 1,
            class_name: "7ème A",
            scale: { id: 1, name: "Sur 20", max_mark: "20.00", pass_mark: "10.00", decimals: 2, mentions: [] },
            terms: [{ term: 5, term_name: "Trimestre 1", average: "14.50", rank: 2, ranked: 30, mention: "Bien", subjects: [] }],
          },
          courses: [
            { id: 2, subject_name: "Français", teacher_name: "Mariama Condé", coefficient: "4.00", marks: [{ term: 5, mark: "14.50" }] },
          ],
        }),
      ),
    );
    renderPage(<ChildPage />, at("/my-children/31"));
    expect(await screen.findByText(/Late · 20 min/)).toBeInTheDocument();
    expect(screen.queryByText("Notes")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Results" }));
    expect(await screen.findByText("Français")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Français" })).not.toBeInTheDocument();
  });

  it("shows homework and where it stands", async () => {
    const item = {
      id: 1,
      subject_name: "Français",
      teacher_name: "Mariama Condé",
      title: "Exercices 4 à 9",
      instructions: "Avec toutes les étapes.",
      due_at: "2026-12-15T18:00:00Z",
      status: "late",
    };
    server.use(http.get(api("/children/31/homework/"), () => HttpResponse.json([item])));
    renderPage(<ChildPage />, at("/my-children/31?tab=homework"));
    expect(await screen.findByText("Exercices 4 à 9")).toBeInTheDocument();
    expect(screen.getByText("Late")).toBeInTheDocument();
  });

  it("shows the ID card", async () => {
    renderPage(<ChildPage />, at("/my-children/31?tab=card"));
    const card = await screen.findByRole("article", { name: "School ID card" });
    expect(card).toHaveTextContent("ALP-2026-0007");
    expect(card).toHaveTextContent("7ème A");
  });

  it("does not open someone else's child", async () => {
    renderPage(<ChildPage />, at("/my-children/99"));
    expect(await screen.findByText("This page is not about one of your children.")).toBeInTheDocument();
  });
});

it("shows a student their own card", async () => {
  server.use(http.get(api("/my-card/"), () => HttpResponse.json(child.card)));
  renderPage(<MyCardPage />, { auth: studentAuth() });
  expect(await screen.findByText("ALP-2026-0007")).toBeInTheDocument();
});
