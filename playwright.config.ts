import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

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
    // Video off por defecto: requiere ffmpeg descargado en AppData y en
    // entornos corporativos con AppLocker no se puede ejecutar. Los traces
    // ya nos dan replay completo; el video es redundante.
    video: 'off',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  expect: {
    timeout: 7_000,
  },
  projects: [
    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
      testMatch: /tests\/ui\/.*\.spec\.ts/,
    },
    {
      name: 'edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
      testMatch: /tests\/ui\/.*\.spec\.ts/,
    },
    {
      name: 'api',
      use: {
        baseURL: 'https://petstore.swagger.io/v2',
        extraHTTPHeaders: {
          'Content-Type': 'application/json',
          'accept': 'application/json',
        },
      },
      testMatch: /tests\/api\/.*\.spec\.ts/,
    },
  ],
});
