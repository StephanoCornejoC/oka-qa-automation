import { test as setup, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { adminUser } from '../../src/fixtures/credentials';
import { createDisposableUser, defaultTestPassword } from '../../src/fixtures/users';

const essAuthFile = 'playwright/.auth/ess.json';

setup('crear usuario ESS y guardar su storageState', async ({ page, context }) => {
  // 1) Login como admin: lo necesitamos para crear el user ESS.
  //    No usamos storageState heredado porque este setup tiene que
  //    poder correr aún si nunca corrió auth.setup.ts antes.
  const login = new LoginPage(page);
  await login.goto();
  await login.login(adminUser.username, adminUser.password);
  await new DashboardPage(page).expectLoaded();

  // 2) Crear un user con rol ESS. El default de createDisposableUser
  //    en src/fixtures/users.ts ya pone role: 'ESS', así que el
  //    builder hace lo correcto.
  const essUsername = `ess_${Date.now()}`;
  await createDisposableUser(page, essUsername);

  // 3) Cerrar sesión del admin antes de loguearse con el ESS.
  //    clearCookies invalida la sesión a nivel HTTP — más limpio que
  //    navegar al logout del menú.
  await context.clearCookies();

  // 4) Login con el nuevo user ESS.
  await login.goto();
  await login.login(essUsername, defaultTestPassword);

  // 5) Confirmar que el login no falló. Un ESS no tiene el mismo
  //    dashboard que el admin, así que NO usamos expectLoaded(). En
  //    su lugar, verificamos que ya no estamos en /auth/login.
  await expect(page).not.toHaveURL(/.*\/auth\/login/);

  // 6) Guardar las cookies del ESS para reutilizar en los specs.
  await context.storageState({ path: essAuthFile });
});
