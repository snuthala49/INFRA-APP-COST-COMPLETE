import { defineConfig, devices } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const frontendPort = process.env.PW_FRONTEND_PORT || '3000';
const backendPort = process.env.PW_BACKEND_PORT || '5000';
const frontendUrl = `http://127.0.0.1:${frontendPort}`;
const backendUrl = `http://127.0.0.1:${backendPort}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5000 },
  fullyParallel: true,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.PW_BASE_URL || frontendUrl,
    headless: true,
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: process.env.CI ? [
    {
      command: `python3 -m flask --app app run --host 127.0.0.1 --port ${backendPort}`,
      cwd: '../backend',
      env: { ...process.env, ANALYTICS_DB_PATH: join(tmpdir(), `infracostiq-playwright-${process.pid}.sqlite3`) },
      url: `${backendUrl}/api/health`,
      timeout: 60_000,
      reuseExistingServer: false,
    },
    {
      command: `npm run dev -- -p ${frontendPort}`,
      env: { ...process.env, NEXT_PUBLIC_API_URL: backendUrl, NEXT_DIST_DIR: '.next-playwright' },
      url: frontendUrl,
      timeout: 120_000,
      reuseExistingServer: false,
    },
  ] : undefined,
});
