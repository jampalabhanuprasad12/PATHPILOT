import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => window.localStorage.clear());
});

/** The app shell shows a hamburger below the lg breakpoint, so open it before using a nav link. */
async function openNavIfCollapsed(page: Page) {
  const menu = page.getByRole('button', { name: 'Open menu' });
  if (await menu.isVisible()) await menu.click();
}

async function navTo(page: Page, name: string, exact = false) {
  await openNavIfCollapsed(page);
  await page.getByRole('link', { name, exact }).click();
}

test('landing communicates the problem and offers working CTAs', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText("Your Future Doesn't Need Guesswork");
  await expect(page.getByRole('button', { name: 'Start My Career Journey' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Explore Career Paths' })).toBeVisible();
});

test('Arjun demo journey: dashboard → roadmap milestone → updated progress', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: "Run Arjun's demo journey" }).click();
  // The dashboard is a lazy chunk; first navigation can take a moment while Vite compiles it.
  await expect(page.getByRole('heading', { name: /Welcome back, Arjun/ })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Working toward Python Developer/)).toBeVisible();

  await navTo(page, 'My Roadmap');
  await expect(page.getByRole('heading', { name: /Your path to Python Developer/ })).toBeVisible();
  await page.getByRole('button', { name: /Mark stage complete/ }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'Milestone complete' })).toBeVisible();

  await navTo(page, 'Dashboard', true);
  await expect(page.getByText(/1 milestone/i)).toBeVisible({ timeout: 10_000 });
});

test('onboarding validates, persists and reaches career discovery', async ({ page }) => {
  await page.goto('/#/onboarding');
  await page.getByRole('button', { name: /Continue/i }).click();
  await expect(page.getByRole('alert')).toContainText('enter your name');

  await page.getByLabel('Your name').fill('Kavya');
  await page.getByRole('button', { name: /Intermediate \/ Class 12/ }).click();
  await page.getByLabel('Current class / year').fill('12th');
  await page.getByRole('button', { name: /Continue/i }).click();

  await page.getByRole('button', { name: 'data', exact: true }).click();
  await page.getByRole('button', { name: /Skip for now/i }).click();
  await page.getByRole('button', { name: /Skip for now/i }).click();
  await page.getByRole('button', { name: /Skip for now/i }).click();
  await page.getByRole('button', { name: /Doing & building/i }).click();
  await page.getByRole('button', { name: /Save profile & see careers/i }).click();

  await expect(page.getByRole('heading', { name: /Directions worth exploring, Kavya/ })).toBeVisible();
  await expect(page.getByText(/not a scientific aptitude result/i)).toBeVisible();
});

test('opportunity hub never presents demo records as real and exposes accessible dialog', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: "Run Arjun's demo journey" }).click();
  await expect(page.getByRole('heading', { name: /Welcome back, Arjun/ })).toBeVisible({ timeout: 20_000 });
  await navTo(page, 'Opportunities');
  await expect(page.getByText(/DEMO · not real/).first()).toBeVisible();
  await expect(page.getByText(/Verified directory/i).first()).toBeVisible();
  await page.getByRole('button', { name: /Why this matches/i }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(/not a selection probability/i)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('landing skips WebGL and shows the static illustration', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('img', { name: /Illustration of a career path/i })).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
  });
});

test('mobile navigation opens, exposes links and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('banner').getByRole('button', { name: 'Open workspace' }).click();
  const menu = page.getByRole('button', { name: 'Open menu' });
  await menu.click();
  const nav = page.getByRole('navigation', { name: 'Main navigation' }).first();
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link', { name: 'My Roadmap' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
});
