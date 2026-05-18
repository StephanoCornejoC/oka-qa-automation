import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { adminUser } from '../../src/fixtures/credentials';

const adminAuthFile = 'playwright/.auth/admin.json';

setup('autenticar como admin y guardar storageState', async ({ page }) => {
  const login = new LoginPage(page);
  const dashboard = new DashboardPage(page);

  await login.goto();
  await login.login(adminUser.username, adminUser.password);
  await dashboard.expectLoaded();

  await page.context().storageState({ path: adminAuthFile });
});
