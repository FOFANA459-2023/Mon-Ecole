import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, api as client } from "@/lib/api/client";
import type { Message, MessageDetail } from "@/lib/api/types";
import { formFields, studentAuth, teacher } from "@/test/learning";
import { renderPage } from "@/test/render";
import { api, page, server } from "@/test/server";

import { MessagesPage } from "./MessagesPage";

afterEach(() => vi.restoreAllMocks());

const groups = [
  { kind: "my_teachers", id: null, label: "", count: 8 },
  { kind: "class", id: 1, label: "7ème A", count: 21 },
];

const outing: Message = {
  id: 12,
  thread: 12,
  subject: "School outing",
  excerpt: "We leave at 8.",
  sender: teacher,
  audiences: [{ kind: "class", id: 1, label: "7ème A" }],
  cc: [],
  recipients_count: null,
  read_count: null,
  read: false,
  folder: "inbox",
  flagged: false,
  is_mine: false,
  attachment_name: "",
  created_at: new Date().toISOString(),
} as unknown as Message;

const detail = {
  id: 12,
  subject: "School outing",
  messages: [{ ...outing, body: "We leave at 8.\nBring water." }],
} as unknown as MessageDetail;

/** What the page asked the mailbox to do. */
let actions: unknown[];

beforeEach(() => {
  actions = [];
  server.use(
    http.get(api("/messages/"), () => HttpResponse.json(page([outing]))),
    http.get(api("/messages/folders/"), () => HttpResponse.json({ unread: 1, drafts: 0 })),
    http.get(api("/messages/audiences/"), () => HttpResponse.json(groups)),
    http.get(api("/messages/people/"), () => HttpResponse.json([teacher])),
    http.get(api("/messages/12/"), () => HttpResponse.json(detail)),
    http.post(api("/messages/actions/"), async ({ request }) => {
      actions.push(await request.json());
      return HttpResponse.json({ changed: 1 });
    }),
    http.post(api("/messages/drafts/"), () => HttpResponse.json({ id: 3 }, { status: 201 })),
    http.delete(api("/messages/drafts/3/"), () => new HttpResponse(null, { status: 204 })),
  );
});

const show = (path = "/messages") =>
  renderPage(<MessagesPage />, { auth: studentAuth(), path, pattern: "/messages/:id?" });

describe("The mailbox", () => {
  it("has the folders of an email program, and asks for the one that is opened", async () => {
    const asked: string[] = [];
    server.use(
      http.get(api("/messages/"), ({ request }) => {
        asked.push(new URL(request.url).searchParams.get("box") ?? "");
        return HttpResponse.json(page([outing]));
      }),
    );
    show();
    const folders = screen.getByRole("navigation", { name: "Folders" });
    expect(within(folders).getAllByRole("button").map((b) => b.textContent?.replace(/\d+$/, ""))).toEqual([
      "Inbox",
      "Flagged",
      "Drafts",
      "Sent",
      "Archive",
      "Deleted",
    ]);
    expect(await screen.findByRole("link", { name: /School outing/ })).toBeInTheDocument();
    await userEvent.click(within(folders).getByRole("button", { name: "Sent" }));
    await waitFor(() => expect(asked).toEqual(["inbox", "sent"]));
  });

  it("opens a message, marks it read once, and deletes it", async () => {
    show();
    await userEvent.click(await screen.findByRole("link", { name: /School outing/ }));
    expect(await screen.findByText(/Bring water/)).toBeInTheDocument();
    await waitFor(() => expect(actions).toEqual([{ action: "read", ids: [12] }]));

    const bar = screen.getByRole("toolbar");
    await userEvent.click(within(bar).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(actions[1]).toEqual({ action: "delete", ids: [12] }));
    expect(await screen.findByText("Choose a message to read it")).toBeInTheDocument();
    expect(actions).toHaveLength(2);
  });

  it("applies a command to the ticked messages", async () => {
    show();
    const bar = screen.getByRole("toolbar");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Select “School outing”" }));
    expect(screen.getByRole("heading", { name: "1 selected" })).toBeInTheDocument();
    expect(within(bar).getByRole("button", { name: "Reply" })).toBeDisabled();
    await userEvent.click(within(bar).getByRole("button", { name: "Flag" }));
    await waitFor(() => expect(actions).toEqual([{ action: "flag", ids: [12] }]));
  });

  it("asks before deleting for good", async () => {
    server.use(
      http.get(api("/messages/"), () => HttpResponse.json(page([{ ...outing, read: true, folder: "deleted" }]))),
    );
    show("/messages?box=deleted");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Select “School outing”" }));
    await userEvent.click(within(screen.getByRole("toolbar")).getByRole("button", { name: "Delete for good" }));
    expect(actions).toEqual([]);
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(actions).toEqual([{ action: "purge", ids: [12] }]));
  });
});

describe("Writing a message", () => {
  it("goes to a group and, in copy, to a person found by name", async () => {
    const post = vi.spyOn(client, "post").mockResolvedValue({ id: 7 });
    const { router } = show("/messages?compose=new");

    const to = await screen.findByRole("combobox", { name: "To" });
    await userEvent.click(to);
    expect(screen.queryByRole("option", { name: /Everyone|All students/ })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole("option", { name: /Class 7ème A/ }));
    await userEvent.click(screen.getByRole("button", { name: "Cc" }));
    await userEvent.type(screen.getByRole("combobox", { name: "Cc" }), "mari");
    await screen.findByRole("option", { name: /Mariama Condé/ });
    await userEvent.keyboard("{Enter}");
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Subject"), "Absence");
    await userEvent.type(screen.getByLabelText("Message"), "Je serai absent.");
    await userEvent.click(send);

    await waitFor(() => expect(router.state.location.search).toBe(""));
    const sent = formFields(post.mock.calls.find(([path]) => path === "/messages/")?.[1]);
    expect(JSON.parse(sent.to)).toEqual([{ kind: "class", id: 1 }]);
    expect(JSON.parse(sent.cc)).toEqual([{ kind: "user", id: 5 }]);
    expect(sent.subject).toBe("Absence");
  });

  it("says why the school refused a recipient and keeps the text", async () => {
    vi.spyOn(client, "post").mockRejectedValue(
      new ApiError(400, {
        code: "validation_error",
        message: "Invalid",
        fields: { to: ["You cannot write to this person."] },
      }),
    );
    show("/messages?compose=5");
    await userEvent.type(await screen.findByLabelText("Subject"), "Bonjour");
    await userEvent.type(screen.getByLabelText("Message"), "Salut");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("You cannot write to this person.")).toBeInTheDocument();
    expect(screen.getByLabelText("Message")).toHaveValue("Salut");
  });

  it("answers the author under the same subject", async () => {
    const post = vi.spyOn(client, "post").mockResolvedValue({ id: 13 });
    show("/messages/12?compose=reply:12");
    expect(await screen.findByLabelText("Subject")).toHaveValue("Re: School outing");
    await userEvent.type(screen.getByLabelText("Message"), "Thank you");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await waitFor(() => expect(post.mock.calls.some(([path]) => path === "/messages/")).toBe(true));
    const sent = formFields(post.mock.calls.find(([path]) => path === "/messages/")?.[1]);
    expect(sent.reply_to).toBe("12");
    expect(JSON.parse(sent.to)).toEqual([{ kind: "user", id: 5 }]);
  });

  it("leaves the reader in the folder opened while the message was going", async () => {
    let arrive: (value: unknown) => void = () => {};
    const told = vi.spyOn(toast, "success");
    vi.spyOn(client, "post").mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    const { router } = show("/messages?compose=5");
    await userEvent.type(await screen.findByLabelText("Subject"), "Bonjour");
    await userEvent.type(screen.getByLabelText("Message"), "Salut");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Sent/ })[0]);
    expect(router.state.location.search).toBe("?box=sent");
    const moves = vi.fn();
    router.subscribe(moves);
    arrive({ id: 9 });
    await waitFor(() => expect(told).toHaveBeenCalledWith("Message sent"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(moves).not.toHaveBeenCalled();
    expect(router.state.location.search).toBe("?box=sent");
  });

  it("shows the message just sent in a folder that was still loading", async () => {
    let gone = false;
    let arrive: (value: unknown) => void = () => {};
    let release: () => void = () => {};
    const early = new Promise<void>((resolve) => (release = resolve));
    let asked = 0;
    server.use(
      http.get(api("/messages/"), async ({ request }) => {
        if (new URL(request.url).searchParams.get("box") !== "sent") return HttpResponse.json(page([]));
        asked += 1;
        const list = page(gone ? [{ ...outing, subject: "Bonjour" }] : []);
        if (asked === 1) await early; // Read before the message had gone, received after.
        return HttpResponse.json(list);
      }),
    );
    vi.spyOn(client, "post").mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    show("/messages?compose=5");
    await userEvent.type(await screen.findByLabelText("Subject"), "Bonjour");
    await userEvent.type(screen.getByLabelText("Message"), "Salut");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await userEvent.click(screen.getAllByRole("button", { name: /Sent/ })[0]);
    await waitFor(() => expect(asked).toBe(1));
    gone = true;
    arrive({ id: 9 });
    await new Promise((resolve) => setTimeout(resolve, 20));
    release();
    expect(await screen.findByRole("link", { name: /Bonjour/ })).toBeInTheDocument();
  });

  it("quotes the original when forwarding", async () => {
    show("/messages/12?compose=forward:12");
    expect(await screen.findByLabelText("Subject")).toHaveValue("Fw: School outing");
    expect((screen.getByLabelText("Message") as HTMLTextAreaElement).value).toMatch(
      /From: Mariama Condé[\s\S]*Subject: School outing[\s\S]*Bring water/,
    );
  });

  it("keeps an unfinished message as a draft, once", async () => {
    const post = vi.spyOn(client, "post").mockResolvedValue({ id: 3 });
    const patch = vi.spyOn(client, "patch").mockResolvedValue({ id: 3 });
    show("/messages?compose=new");
    await userEvent.type(await screen.findByLabelText("Subject"), "Trip");
    expect(await screen.findByText("Draft saved", undefined, { timeout: 3000 })).toBeInTheDocument();
    expect(post).toHaveBeenCalledTimes(1);
    await userEvent.type(screen.getByLabelText("Message"), "Hello");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(patch).toHaveBeenCalledWith("/messages/drafts/3/", expect.objectContaining({ body: "Hello" })),
    );
    expect(post).toHaveBeenCalledTimes(1);
  });
});
