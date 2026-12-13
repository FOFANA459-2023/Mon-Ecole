import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, api as client } from "@/lib/api/client";
import { formFields, studentAuth, teacher } from "@/test/learning";
import { renderPage } from "@/test/render";
import { api, server } from "@/test/server";

import { ComposeDialog } from "./ComposeDialog";

afterEach(() => vi.restoreAllMocks());

const groups = [
  { kind: "my_teachers", id: null, label: "", count: 8 },
  { kind: "class", id: 1, label: "7ème A", count: 21 },
];

describe("ComposeDialog", () => {
  it("writes to a group and to a person found by name", async () => {
    server.use(
      http.get(api("/messages/audiences/"), () => HttpResponse.json(groups)),
      http.get(api("/messages/people/"), () => HttpResponse.json([teacher])),
    );
    const post = vi.spyOn(client, "post").mockResolvedValue({ id: 7 });
    const onSent = vi.fn();
    renderPage(<ComposeDialog onClose={vi.fn()} onSent={onSent} />, { auth: studentAuth() });

    await userEvent.click(await screen.findByRole("button", { name: /Class 7ème A/ }));
    expect(screen.queryByRole("button", { name: /Everyone|All students/ })).not.toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText("Look up a name"), "mari");
    await userEvent.click(await screen.findByRole("button", { name: /Mariama Condé/ }));
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toBeDisabled();
    await userEvent.type(screen.getByLabelText("Subject"), "Absence");
    await userEvent.type(screen.getByLabelText("Message"), "Je serai absent.");
    await userEvent.click(send);

    await waitFor(() => expect(onSent).toHaveBeenCalledWith(7));
    const sent = formFields(post.mock.calls[0][1]);
    expect(JSON.parse(sent.to)).toEqual([
      { kind: "class", id: 1 },
      { kind: "user", id: 5 },
    ]);
    expect(sent.subject).toBe("Absence");
  });

  it("says why the school refused a recipient and keeps the text", async () => {
    server.use(http.get(api("/messages/audiences/"), () => HttpResponse.json(groups)));
    vi.spyOn(client, "post").mockRejectedValue(
      new ApiError(400, {
        code: "validation_error",
        message: "Invalid",
        fields: { to: ["You cannot write to this person."] },
      }),
    );
    const onSent = vi.fn();
    renderPage(<ComposeDialog initial={[{ kind: "user", id: 99, label: "X" }]} onClose={vi.fn()} onSent={onSent} />, {
      auth: studentAuth(),
    });
    await userEvent.type(screen.getByLabelText("Subject"), "Bonjour");
    await userEvent.type(screen.getByLabelText("Message"), "Salut");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("You cannot write to this person.")).toBeInTheDocument();
    expect(screen.getByLabelText("Message")).toHaveValue("Salut");
    expect(onSent).not.toHaveBeenCalled();
  });
});
