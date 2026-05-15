import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { adminUser } from '../../src/fixtures/credentials';

test.describe('E-UI-01 | Login - flujo completo', () => {
  test('login exitoso redirige al dashboard y muestra el usuario', async ({ page }) => {
    const login = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    await login.goto();
    await login.login(adminUser.username, adminUser.password);

    await dashboard.expectLoaded();
    // El user dropdown deberia tener algun texto. No hardcodeo "Admin"
    // porque depende del PIM record del demo y a veces lo cambian.
    const userName = await dashboard.getUserName();
    expect(userName.trim().length).toBeGreaterThan(0);
  });

  test('login fallido con password incorrecto muestra "Invalid credentials"', async ({ page }) => {
    const login = new LoginPage(page);

    await login.goto();
    await login.login(adminUser.username, 'definitelyWrong123');

    await expect(login.invalidCredentialsAlert).toBeVisible();
    await expect(page).not.toHaveURL(/.*\/dashboard\/index/);
  });

  test('login fallido con usuario vacio dispara mensaje "Required"', async ({ page }) => {
    const login = new LoginPage(page);

    await login.goto();
    // Dejo username vacio a proposito, password lo lleno para aislar la validacion
    await login.passwordInput.fill('whatever123');
    await login.loginButton.click();

    const errors = await login.getFieldErrorTexts();
    expect(errors).toContain('Required');
  });

  test('logout devuelve a la pantalla de login', async ({ page }) => {
    const login = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    await login.goto();
    await login.login(adminUser.username, adminUser.password);
    await dashboard.expectLoaded();

    await dashboard.logout();

    await expect(page).toHaveURL(/.*\/auth\/login/);
    await expect(login.usernameInput).toBeVisible();
  });

  test('acceso directo a URL protegida sin sesion redirige al login', async ({ page }) => {
    // Sin loguearse, intento entrar al dashboard directo
    await page.goto('/web/index.php/dashboard/index');

    await expect(page).toHaveURL(/.*\/auth\/login/);
    await expect(page.getByPlaceholder('Username')).toBeVisible();
  });
});
