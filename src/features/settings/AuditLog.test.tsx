import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";

import { renderPage } from "@/test/render";
import { api, page, server } from "@/test/server";

import { AuditLogPage } from "./AuditLogPage";

it("says from which device and roughly where, with the details on opening", async () => {
  const entry = {
    id: 1,
    action: "archive",
    module: "students",
    entity_type: "Student",
    entity_id: "3",
    summary: "Archived: Awa Diallo",
    old_values: null,
    new_values: null,
    user: 2,
    user_name: "Mamadou Camara",
    ip: "41.223.48.10",
    user_agent: "Mozilla/5.0 (Linux; Android 10; K)",
    device: "Samsung SM-A145F · Android 14 · Chrome",
    city: "Conakry",
    country: "GN",
    request_id: "",
    created_at: "2026-12-15T10:00:00Z",
  };
  server.use(http.get(api("/audit-logs/"), () => HttpResponse.json(page([entry]))));
  renderPage(<AuditLogPage />, { permissions: ["audit.view"] });
  const row = (await screen.findByText("Mamadou Camara")).closest("tr")!;
  expect(row).toHaveTextContent("Samsung SM-A145F · Android 14 · Chrome");
  expect(row).toHaveTextContent("Conakry, Guinea");
  expect(row).toHaveTextContent("Archived");
  expect(screen.getByRole("link", { name: /DB-IP/ })).toHaveAttribute("href", "https://db-ip.com");

  await userEvent.click(row);
  const dialog = await screen.findByRole("dialog");
  expect(within(dialog).getByText("41.223.48.10")).toBeInTheDocument();
  expect(within(dialog).getByText("Mozilla/5.0 (Linux; Android 10; K)")).toBeInTheDocument();
});
