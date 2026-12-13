import { expect, PASSWORD, signIn, test, USERS } from "./fixtures";

test.describe("IT staff", () => {
  test("give a forgetful accountant a temporary password, which only opens the choice of a new one", async ({ page }) => {
    await signIn(page, USERS.it);
    const nav = page.getByRole("navigation").first();
    for (const name of ["Élèves", "Classes", "Paramètres"]) await expect(nav.getByRole("link", { name })).toHaveCount(0);

    // The Director is listed, without any way to touch their password.
    const row = (login: string) => page.getByRole("row").filter({ hasText: login });
    await page.getByPlaceholder("Chercher un nom, un identifiant ou un e-mail").fill("monecole.test");
    await expect(row(USERS.director)).toBeVisible();
    await expect(row(USERS.director).getByRole("button")).toHaveCount(0);

    await row(USERS.accountant).getByRole("button").click();
    await page.getByRole("dialog").getByRole("button", { name: "Nouveau mot de passe" }).click();
    const temporary = await page.getByRole("dialog").locator("dd").nth(1).innerText();

    await page.context().clearCookies();
    await signIn(page, USERS.accountant, PASSWORD, { expectSuccess: false });
    await expect(page.locator("#login")).toBeVisible();
    await signIn(page, USERS.accountant, temporary, { expectSuccess: false });
    await expect(page).toHaveURL(/change-password/);
    // Back to the demo password, for the other tests.
    const fields = page.locator("input[type=password]");
    await fields.nth(0).fill(PASSWORD);
    await fields.nth(1).fill(PASSWORD);
    await page.locator("form button[type=submit]").click();
    await expect(page.getByRole("heading", { level: 1, name: /Bonjour/ })).toBeVisible();
  });

  test("a teacher sees when students last signed in, never how @mobile", async ({ page }) => {
    await signIn(page, USERS.teacher);
    await page.goto("/sign-ins");
    await expect(page).toHaveURL(/\/$/);
    const answer = page.waitForResponse((r) => r.url().includes("/api/v1/students/?") && r.ok());
    await page.goto("/students");
    const body = await (await answer).text();
    expect(body).toContain('"activity":{');
    expect(body).not.toContain('"username"');
  });
});
