import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const adminAuthFile = 'playwright/.auth/admin.json';
const essAuthFile = 'playwright/.auth/ess.json';

const primaryBrowser = isCI
  ? { ...devices['Desktop Chrome'] }
  : { ...devices['Desktop Chrome'], channel: 'chrome' };

const secondaryBrowser = isCI
  ? { ...devices['Desktop Firefox'] }
  : { ...devices['Desktop Edge'], channel: 'msedge' };

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: 'https://opensource-demo.orangehrmlive.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  expect: {
    timeout: 7_000,
  },
  projects: [
    {
      name: 'setup-admin',
      use: primaryBrowser,
      testMatch: /tests\/setup\/auth\.setup\.ts/,
    },
    {
      name: 'setup-ess',
      use: primaryBrowser,
      testMatch: /tests\/setup\/ess\.setup\.ts/,
    },
    {
      name: 'chrome',
      use: { ...primaryBrowser, storageState: adminAuthFile },
      testMatch: /tests\/ui\/.*\.spec\.ts/,
      testIgnore: /tests\/ui\/users-permissions\.spec\.ts/,
      dependencies: ['setup-admin'],
    },
    {
      name: 'edge',
      use: { ...secondaryBrowser, storageState: adminAuthFile },
      testMatch: /tests\/ui\/.*\.spec\.ts/,
      testIgnore: /tests\/ui\/users-permissions\.spec\.ts/,
      dependencies: ['setup-admin'],
    },
    {
      name: 'chrome-ess',
      use: { ...primaryBrowser, storageState: essAuthFile },
      testMatch: /tests\/ui\/users-permissions\.spec\.ts/,
      dependencies: ['setup-ess'],
    },
    {
      name: 'api',
      use: {
        baseURL: 'https://petstore.swagger.io',
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
      },
      testMatch: /tests\/api\/.*\.spec\.ts/,
    },
  ],
});
