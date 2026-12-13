import { expect, signIn, test, USERS } from "./fixtures";

test.describe("student space", () => {
  test("a student sees their own spaces and nothing of the school's management", async ({ page }) => {
    await signIn(page, USERS.student);
    const nav = page.getByRole("navigation").first();
    await expect(nav.getByRole("link", { name: "Cours", exact: true })).toBeVisible();
    for (const name of ["Élèves", "Classes", "Paramètres"]) await expect(nav.getByRole("link", { name })).toHaveCount(0);
    await page.goto("/students");
    await expect(page.getByRole("heading", { name: "Élèves" })).toHaveCount(0);
  });

  test("a question asked by a student reaches the teacher, who answers it", async ({ page }) => {
    const question = `Que réviser pour lundi ? ${Date.now()}`;
    await signIn(page, USERS.student);
    await page.goto("/courses");
    await page.getByRole("link", { name: "Français" }).click();
    await page.getByRole("tab", { name: /Forum/ }).click();
    await page.getByRole("button", { name: "Poser une question" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Question").fill(question);
    await dialog.getByLabel("Précisions").fill("Les chapitres 2 et 3 ?");
    await dialog.getByRole("button", { name: "Publier la question" }).click();
    await expect(page.getByText(question).first()).toBeVisible();

    await page.context().clearCookies();
    await signIn(page, USERS.teacher);
    await page.goto("/forum");
    await page.getByRole("link", { name: question }).click();
    await page.getByLabel("Écrire une réponse").fill("Seulement le chapitre 3.");
    await page.getByRole("button", { name: "Répondre" }).click();
    await expect(page.getByText("Seulement le chapitre 3.")).toBeVisible();
  });

  test("mail goes from the teacher to the class", async ({ page }) => {
    const subject = `Sortie de vendredi ${Date.now()}`;
    await signIn(page, USERS.teacher);
    await page.goto("/messages?compose=new");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox").click();
    await page.getByRole("option", { name: /7ème A/ }).click();
    await dialog.getByLabel("Objet").fill(subject);
    await dialog.getByLabel("Message", { exact: true }).fill("Rendez-vous à 8 h.");
    await dialog.getByRole("button", { name: "Envoyer" }).click();
    await expect(page.getByRole("heading", { name: subject })).toBeVisible();

    await page.context().clearCookies();
    await signIn(page, USERS.student);
    await page.goto("/messages");
    await page.getByRole("link", { name: new RegExp(subject) }).click();
    await expect(page.getByText("Rendez-vous à 8 h.").last()).toBeVisible();
  });
});
