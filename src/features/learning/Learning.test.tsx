import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api as client } from "@/lib/api/client";
import { classmate, course, formFields, homework, studentAuth, topicDetail } from "@/test/learning";
import { renderPage } from "@/test/render";
import { api, page, server } from "@/test/server";

import { HomeworkDetailPage } from "./HomeworkDetailPage";
import { HomeworkDialog } from "./HomeworkDialog";
import { StudentHome } from "./StudentHome";
import { TopicPage } from "./TopicPage";

afterEach(() => vi.restoreAllMocks());

describe("StudentHome", () => {
  it("shows the courses, what is left to hand in this week and the unread mail", async () => {
    server.use(
      http.get(api("/courses/"), () => HttpResponse.json([course])),
      http.get(api("/homework/"), () =>
        HttpResponse.json(page([homework, { ...homework, id: 2, title: "Déjà rendu", status: "done" }])),
      ),
      http.get(api("/forum/"), () => HttpResponse.json(page([]))),
      http.get(api("/messages/unread-count/"), () => HttpResponse.json({ unread: 3 })),
      http.get(api("/agenda/"), () => HttpResponse.json([])),
      http.get(api("/announcements/"), () => HttpResponse.json(page([]))),
    );
    renderPage(<StudentHome />, { auth: studentAuth() });

    const card = (await screen.findByRole("link", { name: "Français" })).closest("article")!;
    expect(within(card).getByText("Mariama Condé")).toBeInTheDocument();
    // Marks are behind "Grades", never on the card itself.
    expect(card).not.toHaveTextContent("12");
    expect(within(card).getByRole("link", { name: "Grades" })).toHaveAttribute("href", "/courses/2?tab=grades");
    expect(within(card).getByText("1 question waiting")).toBeInTheDocument();

    expect(await screen.findByRole("link", { name: /^Exercices 4 à 9/ })).toHaveAttribute("href", "/courses/2/homework/1");
    expect(screen.queryByText("Déjà rendu")).not.toBeInTheDocument();
    const spaces = screen.getByRole("navigation", { name: "My spaces" });
    expect(await within(spaces).findByRole("link", { name: /Mail.*3/ })).toHaveAttribute("href", "/messages");
    expect(within(spaces).getByRole("link", { name: /Homework.*1/ })).toBeInTheDocument();
  });
});

describe("HomeworkDetailPage", () => {
  const at = { path: "/courses/2/homework/1", pattern: "/courses/:courseId/homework/:id" };

  it("lets a student hand in their answer", async () => {
    server.use(http.get(api("/homework/1/"), () => HttpResponse.json(homework)));
    const post = vi.spyOn(client, "post").mockResolvedValue({});
    renderPage(<HomeworkDetailPage />, { auth: studentAuth(), ...at });

    const button = await screen.findByRole("button", { name: "Hand in" });
    expect(button).toBeDisabled();
    await userEvent.type(screen.getByLabelText("My answer"), "Voici mes réponses.");
    await userEvent.click(button);
    expect(post).toHaveBeenCalledWith("/homework/1/submit/", expect.any(FormData));
    expect(formFields(post.mock.calls[0][1])).toEqual({ text: "Voici mes réponses." });
    expect(screen.queryByText("Students' work")).not.toBeInTheDocument();
  });

  it("only asks to tick work given to the teacher in class", async () => {
    server.use(http.get(api("/homework/1/"), () => HttpResponse.json({ ...homework, online: false })));
    renderPage(<HomeworkDetailPage />, { auth: studentAuth(), ...at });
    expect(await screen.findByRole("button", { name: "I have done it" })).toBeInTheDocument();
    expect(screen.queryByLabelText("My answer")).not.toBeInTheDocument();
  });

  it("locks the work once the teacher has commented on it", async () => {
    const submission = {
      id: 4,
      text: "Ma réponse",
      attachment_name: "",
      submitted_at: "2026-12-13T10:00:00Z",
      late: false,
      feedback: "Très bien",
      reviewed_at: "2026-12-14T10:00:00Z",
    };
    server.use(http.get(api("/homework/1/"), () => HttpResponse.json({ ...homework, status: "done", submission })));
    renderPage(<HomeworkDetailPage />, { auth: studentAuth(), ...at });
    expect(await screen.findByText("Très bien")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change my work" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Take it back" })).not.toBeInTheDocument();
  });

  it("shows the teacher each student's work and sends a comment", async () => {
    const submission = { id: 4, text: "Ma réponse", attachment_name: "", submitted_at: "2026-12-13T10:00:00Z", late: true, feedback: "", reviewed_at: null };
    let body: unknown = null;
    server.use(
      http.get(api("/homework/1/"), () =>
        HttpResponse.json({ ...homework, status: null, can_manage: true, handed_in: 1, reviewed: 0, expected: 2 }),
      ),
      http.get(api("/homework/1/submissions/"), () =>
        HttpResponse.json([
          { student: 1, student_name: "Boubacar Bangoura", submission },
          { student: 2, student_name: "Mariama Bah", submission: null },
        ]),
      ),
      http.post(api("/submissions/4/review/"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(submission);
      }),
    );
    renderPage(<HomeworkDetailPage />, { permissions: ["learning.view", "learning.manage"], ...at });
    expect(await screen.findByText("Ma réponse")).toBeInTheDocument();
    expect(screen.getByText("Late")).toBeInTheDocument();
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Comment" }));
    await userEvent.type(screen.getByLabelText("Comment for Boubacar Bangoura"), "Bon travail");
    await userEvent.click(screen.getByRole("button", { name: "Send the comment" }));
    await waitFor(() => expect(body).toEqual({ feedback: "Bon travail" }));
  });
});

describe("HomeworkDialog", () => {
  it("sends new homework to the only course there is, and needs a title", async () => {
    const post = vi.spyOn(client, "post").mockResolvedValue({});
    const onClose = vi.fn();
    renderPage(<HomeworkDialog courses={[course]} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Send to the class" }));
    expect(await screen.findByText("This field is required.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText("Title"), "Dissertation");
    await userEvent.click(screen.getByRole("button", { name: "Send to the class" }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(formFields(post.mock.calls[0][1])).toMatchObject({ class_subject: "2", title: "Dissertation", online: "true" });
  });

  it("does not send an untouched date again", async () => {
    const patch = vi.spyOn(client, "patch").mockResolvedValue({});
    renderPage(<HomeworkDialog item={homework} courses={[course]} onClose={vi.fn()} />);
    await userEvent.type(screen.getByLabelText("Title"), " bis");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(patch).toHaveBeenCalled());
    const sent = formFields(patch.mock.calls[0][1]);
    expect(sent.title).toBe("Exercices 4 à 9 bis");
    expect(sent).not.toHaveProperty("due_at");
  });
});

describe("TopicPage", () => {
  const at = { path: "/forum/1", pattern: "/forum/:id" };

  it("lets a classmate reply, but not choose the answer", async () => {
    let body: unknown = null;
    server.use(
      http.get(api("/forum/1/"), () => HttpResponse.json(topicDetail)),
      http.post(api("/forum/1/reply/"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    renderPage(<TopicPage />, { auth: studentAuth(), ...at });
    expect(await screen.findByText(classmate.name)).toBeInTheDocument();
    expect(screen.getByText("Teacher")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "This answers the question" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Actions" })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Write a reply"), "Merci !");
    await userEvent.click(screen.getByRole("button", { name: "Reply" }));
    await waitFor(() => expect(body).toEqual({ body: "Merci !" }));
    await waitFor(() => expect(screen.getByLabelText("Write a reply")).toHaveValue(""));
  });

  it("lets the one who asked mark the answer", async () => {
    const marked = vi.fn();
    server.use(
      http.get(api("/forum/1/"), () => HttpResponse.json({ ...topicDetail, is_mine: true })),
      http.post(api("/forum/1/answer/3/"), () => {
        marked();
        return HttpResponse.json({});
      }),
    );
    renderPage(<TopicPage />, { auth: studentAuth(), ...at });
    await userEvent.click(await screen.findByRole("button", { name: "This answers the question" }));
    await waitFor(() => expect(marked).toHaveBeenCalled());
  });

  it("takes no reply on a closed question", async () => {
    server.use(http.get(api("/forum/1/"), () => HttpResponse.json({ ...topicDetail, closed: true })));
    renderPage(<TopicPage />, { auth: studentAuth(), ...at });
    expect(await screen.findByText("This question is closed to new replies.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Write a reply")).not.toBeInTheDocument();
  });
});
