import { expect, expectNoSeriousA11yViolations, signIn, test, USERS } from "./fixtures";

test("a parent follows their children and reaches nothing else", async ({ page }) => {
  await signIn(page, USERS.parent);
  const child = page.getByRole("main").getByRole("heading", { level: 2 }).getByRole("link").first();
  await expect(child).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await child.click();
  for (const tab of ["Présences", "Résultats", "Devoirs", "Carte d'élève"]) {
    await page.getByRole("tab", { name: tab }).click();
    await expect(page.getByRole("tab", { name: tab })).toHaveAttribute("aria-selected", "true");
  }
  await expect(page.getByRole("article", { name: "Carte d'élève" })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.goto("/students");
  await expect(page.getByRole("heading", { name: "Élèves" })).toHaveCount(0);
});

test("a student has their ID card", async ({ page }) => {
  await signIn(page, USERS.student);
  await page.goto("/my-card");
  await expect(page.getByRole("article", { name: "Carte d'élève" })).toBeVisible();
});
