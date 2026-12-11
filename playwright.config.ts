import { defineConfig, devices } from '@playwright/test'

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import 'dotenv/config'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const baseURL = 'http://localhost:3107'
process.env.SITE_URL = baseURL
process.env.GA_MEASUREMENT_ID = 'G-ARITMANE2E'
process.env.GA_FALLBACK_ORIGIN = 'http://aritman-fallback.localhost:3107'
if (!process.env.ARITMAN_E2E_DB_DIR) {
  const directory = mkdtempSync(path.join(tmpdir(), 'aritman-e2e-'))
  process.env.ARITMAN_E2E_DB_DIR = directory
  process.once('exit', () => rmSync(directory, { recursive: true, force: true }))
}
process.env.DATABASE_URL = `file:${process.env.ARITMAN_E2E_DB_DIR}/test.db`
process.env.PAYLOAD_SECRET = 'aritman-isolated-playwright-testing-secret'

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests/e2e',
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: 'chromium' },
    },
  ],
  webServer: {
    command: 'pnpm dev --port 3107',
    reuseExistingServer: false,
    url: baseURL,
  },
})
