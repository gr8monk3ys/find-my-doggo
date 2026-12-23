import { defineConfig, devices } from '@playwright/test';
import { OUTSIDE, PORT, SITE } from './tests/e2e/support/env';

// Any Chromium will do where Playwright's own (`npx playwright install chromium`) is unwanted.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined;

/**
 * The real site, built for production, on a throwaway database holding the
 * sample dogs. Place search, email and map pictures are answered by
 * tests/e2e/support/outside-world.mjs, so nothing here leaves the computer.
 */
export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/traces',
  fullyParallel: false,
  // One at a time: the local database is one Postgres in one process.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  // No second tries: a test that sometimes fails is a bug to find.
  retries: 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : [['list']],
  use: { baseURL: SITE, trace: 'retain-on-failure', launchOptions: { executablePath }, timezoneId: 'America/Los_Angeles' },
  projects: [
    // First, while the wall holds only the sample dogs: the pictures to show people.
    { name: 'wall', testMatch: 'wall.spec.ts' },
    { name: 'phone', testIgnore: 'wall.spec.ts', dependencies: ['wall'], use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    { name: 'computer', testIgnore: 'wall.spec.ts', dependencies: ['wall'], use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
  ],
  webServer: [
    {
      command: 'node tests/e2e/support/outside-world.mjs',
      url: OUTSIDE,
      env: { PORT: String(PORT + 99) },
    },
    {
      command: `rm -rf data/e2e && npm run seed && npm run build && npx next start --port ${PORT}`,
      url: `${SITE}/api/health`,
      timeout: 240_000,
      env: {
        DATABASE_URL: './data/e2e/pg',
        UPLOADS_DIR: './data/e2e/uploads',
        NEXT_PUBLIC_SITE_URL: SITE,
        NEXT_PUBLIC_TILE_URL: `${OUTSIDE}/tiles/{z}/{x}/{y}.png`,
        GEOCODER_URL: OUTSIDE,
        RESEND_URL: `${OUTSIDE}/emails`,
        RESEND_API_KEY: 'end-to-end',
        MAIL_FROM: 'Find My Doggo <board@example.com>',
        SUPPORT_EMAIL: 'support@example.com',
      },
    },
  ],
});
