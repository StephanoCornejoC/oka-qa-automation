import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { adminUser } from '../../src/fixtures/credentials';

// Estos tests prueban el flujo de login en si: deben empezar SIN sesion.
// Sobreescribimos el storageState global para arrancar con un contexto
// limpio (sin cookies de admin precargadas).
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('E-UI-01: Login - flujo completo', () => {
  test('Login exitoso con credenciales válidas → validar redirección al dashboard y nombre de usuario visible', async ({ page }) => {
    const login = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    await login.goto();
    await login.login(adminUser.username, adminUser.password);

    await dashboard.expectLoaded();

    const userName = await dashboard.getUserName();
    expect(userName.trim().length).toBeGreaterThan(0);
  });

  test('Login fallido con contraseña incorrecta → validar mensaje de error específico', async ({ page }) => {
    const login = new LoginPage(page);

    await login.goto();
    await login.login(adminUser.username, 'contraseña_incorrecta');

    await expect(login.invalidCredentials).toBeVisible();
    await expect(page).not.toHaveURL(/.*\/dashboard\/index/);
  });

  test('Login fallido con usuario vacío → validar mensaje de campo requerido', async ({ page }) => {
    const login = new LoginPage(page);

    await login.goto();
    await login.passwordInput.fill(adminUser.password);
    await login.loginButton.click();

    const errors = await login.getFieldErrorTexts();
    expect(errors).toContain('Required');
  });

  test('Logout → validar redirección a pantalla de login', async ({ page }) => {
    const login = new LoginPage(page);
    const dashboard = new DashboardPage(page);

    await login.goto();
    await login.login(adminUser.username, adminUser.password);
    await dashboard.expectLoaded();

    await dashboard.logout();

    await expect(page).toHaveURL(/.*\/auth\/login/);
    await expect(login.usernameInput).toBeVisible();
  });

  test('Intento de acceso directo a URL protegida sin sesión → validar redirección al login', async ({ page }) => {
    await page.goto('/web/index.php/dashboard/index');

    await expect(page).toHaveURL(/.*\/auth\/login/);
    await expect(page.getByPlaceholder('Username')).toBeVisible();
  });
});
