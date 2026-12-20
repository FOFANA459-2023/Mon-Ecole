import type { NewLogin } from "@/lib/api/types";

/** What a slip says: a student's new sign-in, a parent's or a colleague's. */
export type LoginSlip = Pick<NewLogin, "full_name" | "username" | "temporary_password">;

type Labels = { title: string; address: string; username: string; password: string; note: string };

/**
 * One slip per person, to cut out and hand over. The page is built from text nodes (a name is never read as
 * HTML) and styled through the DOM, which the site's content security policy allows.
 */
export function printLogins(logins: LoginSlip[], labels: Labels): boolean {
  const page = window.open("", "_blank");
  if (!page) return false;
  const { document: doc } = page;
  doc.title = labels.title;
  Object.assign(doc.body.style, { fontFamily: "system-ui, sans-serif", margin: "12mm", color: "#000" });
  const line = (parent: HTMLElement, text: string, style: Partial<CSSStyleDeclaration> = {}) => {
    const p = doc.createElement("p");
    p.textContent = text;
    Object.assign(p.style, { margin: "0 0 4px", fontSize: "12px", ...style });
    parent.append(p);
  };
  for (const login of logins) {
    const slip = doc.createElement("div");
    Object.assign(slip.style, {
      border: "1px dashed #777",
      padding: "8px 12px",
      marginBottom: "8px",
      breakInside: "avoid",
    });
    line(slip, login.full_name, { fontSize: "15px", fontWeight: "600" });
    line(slip, `${labels.address} : ${window.location.origin}`);
    line(slip, `${labels.username} : ${login.username}`, { fontFamily: "monospace", fontSize: "14px" });
    line(slip, `${labels.password} : ${login.temporary_password}`, { fontFamily: "monospace", fontSize: "14px" });
    line(slip, labels.note, { color: "#444", fontSize: "11px" });
    doc.body.append(slip);
  }
  page.focus();
  page.print();
  return true;
}
