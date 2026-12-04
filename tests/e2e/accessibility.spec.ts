import { expect, test, type Page } from '@playwright/test';
import axe from 'axe-core';

interface ViolationSummary {
  id: string;
  impact: string | null;
  targets: string[];
}

/**
 * Inject the locally installed axe-core build and run the WCAG 2.0/2.1/2.2 A+AA
 * rule set against the live app. Only a compact summary is returned so failures
 * are readable in CI.
 */
async function audit(page: Page): Promise<ViolationSummary[]> {
  await page.addScriptTag({ content: axe.source });
  return page.evaluate(async () => {
    const runner = (window as unknown as { axe: { run: (context: Document, options: unknown) => Promise<{ violations: { id: string; impact: string | null; nodes: { target: string[] }[] }[] }> } }).axe;
    const result = await runner.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      targets: violation.nodes.map((node) => node.target.join(' ')),
    }));
  });
}

test.describe('automated WCAG audit', () => {
  test('landing page has no detectable WCAG A/AA violations', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });

  test('demo dashboard has no detectable WCAG A/AA violations', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: "Run Arjun's demo journey" }).click();
    await expect(page.getByRole('heading', { name: /Welcome back, Arjun/ })).toBeVisible({ timeout: 20_000 });
    expect(await audit(page)).toEqual([]);
  });
});
