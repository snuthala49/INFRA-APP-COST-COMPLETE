import { test, expect } from '@playwright/test';
import fs from 'fs';

test('take overview screenshot after calculate', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByLabel('Required vCPU per instance').fill('2');
  await page.getByLabel('Required RAM per instance (GB)').fill('8');
  await page.getByLabel('Storage scenario total (GB)').fill('100');
  await page.getByTestId('calculate-btn').click();
  // wait for any card to render
  await page.locator('[data-testid^="card-"]').first().waitFor({ state: 'visible', timeout: 10000 });

  const main = page.locator('body');
  const screenshotPath = testInfo.outputPath('overview.png');
  await main.screenshot({ path: screenshotPath, animations: 'disabled' });
  expect(fs.existsSync(screenshotPath)).toBeTruthy();
});
