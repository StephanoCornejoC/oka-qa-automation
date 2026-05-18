import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { adminUser } from '../../src/fixtures/credentials';
import { createDisposableUser, defaultTestPassword } from '../../src/fixtures/users';

const essAuthFile = 'playwright/.auth/ess.json';

setup('crear usuario ESS y guardar su storageState', async ({ page, context }) => {
  setup.setTimeout(90_000);

  const login = new LoginPage(page);
  await login.goto();
  await login.login(adminUser.username, adminUser.password);
  await new DashboardPage(page).expectLoaded();

  const essUsername = `ess_${Date.now()}`;
  await createDisposableUser(page, essUsername);

  await context.clearCookies();

  await login.goto();
  await login.login(essUsername, defaultTestPassword);

  await expect(page).not.toHaveURL(/.*\/auth\/login/);

  await context.storageState({ path: essAuthFile });
});
