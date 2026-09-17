import { expect, type Page } from "@playwright/test";

export async function login(
  page: Page,
  email = "maya@queryhub.dev",
  password = "DemoPass123!",
) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await finishOnboardingIfNeeded(page);
  await expect(page).toHaveURL(/\/home/);
}

export async function finishOnboardingIfNeeded(page: Page) {
  // /home can redirect to onboarding after the initial navigation.
  const skip = page.getByRole("button", { name: "Skip", exact: true });
  const composer = page.getByRole("button", {
    name: "What do you want to know?",
  });
  await expect(skip.or(composer).first()).toBeVisible({ timeout: 15_000 });
  if (await skip.isVisible()) await skip.click();
  await expect(composer.first()).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(/\/home/);
}

export async function logout(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);
}
