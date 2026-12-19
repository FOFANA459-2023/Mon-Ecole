import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";

import { api, server } from "@/test/server";

import { downloadFile } from "./files";

const { toast } = vi.hoisted(() => ({
  toast: { loading: vi.fn(() => 7), success: vi.fn(), dismiss: vi.fn() },
}));
vi.mock("sonner", () => ({ toast }));

const pdf = () =>
  server.use(
    http.get(api("/students/1/card/"), () =>
      HttpResponse.arrayBuffer(new TextEncoder().encode("%PDF-1.4").buffer, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="carte-STU-1.pdf"',
        },
      }),
    ),
  );

describe("downloadFile", () => {
  const saved: string[] = [];
  beforeEach(() => {
    saved.length = 0;
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => "blob:card");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download);
    });
  });
  afterEach(() => vi.restoreAllMocks());

  it("saves the document under the name the school gave it, without opening an empty tab", async () => {
    pdf();
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    await downloadFile("/students/1/card/");
    expect(saved).toEqual(["carte-STU-1.pdf"]);
    expect(open).not.toHaveBeenCalled();
    expect(toast.loading).toHaveBeenCalled();
  });

  it("offers to open what a browser can show", async () => {
    pdf();
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    await downloadFile("/students/1/card/");
    const options = toast.success.mock.calls[0][1] as { action: { onClick: () => void } };
    options.action.onClick();
    expect(open).toHaveBeenCalledWith("blob:card", "_blank", "noopener");
  });

  it("takes the waiting message away and reports the reason when the server refuses", async () => {
    server.use(
      http.get(api("/students/1/card/"), () =>
        HttpResponse.json({ error: { code: "not_found", message: "Introuvable" } }, { status: 404 }),
      ),
    );
    await expect(downloadFile("/students/1/card/")).rejects.toMatchObject({ status: 404 });
    expect(toast.dismiss).toHaveBeenCalledWith(7);
    expect(saved).toEqual([]);
  });
});
