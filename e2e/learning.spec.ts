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

  test("mail goes from the teacher to the class, and can be searched, deleted and restored", async ({ page }) => {
    const subject = `Sortie de vendredi ${Date.now()}`;
    await signIn(page, USERS.teacher);
    await page.goto("/messages?compose=new");
    await page.getByRole("combobox", { name: "À", exact: true }).click();
    await page.getByRole("option", { name: /7ème A/ }).click();
    await page.getByLabel("Objet").fill(subject);
    await page.getByLabel("Message", { exact: true }).fill("Rendez-vous à 8 h.");
    await page.getByRole("button", { name: "Envoyer" }).click();
    const folders = page.getByRole("navigation", { name: "Dossiers" });
    await folders.getByRole("button", { name: /Envoyés/ }).click();
    await expect(page.getByRole("link", { name: new RegExp(subject) })).toBeVisible();

    await page.context().clearCookies();
    await signIn(page, USERS.student);
    await page.goto("/messages");
    const mail = page.getByRole("link", { name: new RegExp(subject) });
    await mail.click();
    await expect(page.getByRole("article").getByText("Rendez-vous à 8 h.")).toBeVisible();
    await page.getByRole("toolbar").getByRole("button", { name: "Supprimer" }).click();
    await expect(mail).toHaveCount(0);

    await folders.getByRole("button", { name: /Supprimés/ }).click();
    await mail.click();
    await page.getByRole("toolbar").getByRole("button", { name: "Restaurer" }).click();
    await expect(mail).toHaveCount(0);
    await folders.getByRole("button", { name: /Réception/ }).click();
    await page.getByPlaceholder("Rechercher dans la messagerie").fill(subject);
    await expect(mail).toBeVisible();
  });
});
