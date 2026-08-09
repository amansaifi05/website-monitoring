import { expect, test } from '@playwright/test';

test('website checker returns a visible result', async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/');
  await page.locator('#cta').scrollIntoViewIfNeeded();
  await page.locator('#website-url').fill('https://google.com');
  await page.getByRole('button', { name: /check website/i }).click();

  const checker = page.locator('#cta');
  await expect(checker.getByText('HTTP Code')).toBeVisible({ timeout: 30000 });
  await expect(checker.getByText('Response', { exact: true })).toBeVisible();
  await expect(checker.getByText('Checked', { exact: true })).toBeVisible();
  await expect(checker.getByText('UP', { exact: true })).toBeVisible();

  await page.screenshot({ path: 'browser-smoke.png', fullPage: true });
});
