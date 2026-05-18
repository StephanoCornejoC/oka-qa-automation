import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const adminAuthFile = 'playwright/.auth/admin.json';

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
    // Video off: requiere ffmpeg descargado en AppData y en entornos
    // corporativos con AppLocker no se puede ejecutar. Los traces ya dan
    // replay completo con DOM snapshots; el video es redundante.
    video: 'off',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  expect: {
    timeout: 7_000,
  },
  projects: [
    // Setup project: corre PRIMERO y deja un storageState que los demás
    // projects reutilizan. Esto evita repetir login en cada test.
    // Usa channel: chrome igual que los projects dependientes — sin esto
    // intenta lanzar el chromium-headless-shell descargado en AppData,
    // que AppLocker bloquea en entornos corporativos.
    {
      name: 'setup',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
      testMatch: /tests\/setup\/.*\.setup\.ts/,
    },
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
        storageState: adminAuthFile,
      },
      testMatch: /tests\/ui\/.*\.spec\.ts/,
      dependencies: ['setup'],
    },
    {
      name: 'edge',
      use: {
        ...devices['Desktop Edge'],
        channel: 'msedge',
        storageState: adminAuthFile,
      },
      testMatch: /tests\/ui\/.*\.spec\.ts/,
      dependencies: ['setup'],
    },
    {
      name: 'api',
      use: {
        // baseURL sin path: cuando un request usa path absoluto (empieza
        // con /), URL resolution reemplaza el path del baseURL. Si lo
        // ponemos como '.../v2', el /v2 se pierde. Lo declaramos en el
        // PetstoreClient como prefijo explícito.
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
