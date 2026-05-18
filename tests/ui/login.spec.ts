import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { adminUser } from '../../src/fixtures/credentials';

test.describe('E-UI-01: Login - flujo completo', () => {
  test('Login exitoso con credenciales válidas → validar redirección al dashboard y nombre de usuario visible', async ({ page }) => {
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

  test('Login fallido con contraseña incorrecta → validar mensaje de error específico', async ({ page }) => {
    const login = new LoginPage(page);

    await login.goto();
    await login.login(adminUser.username, 'definitelyWrong123');

    await expect(login.invalidCredentials).toBeVisible();
    await expect(page).not.toHaveURL(/.*\/dashboard\/index/);
  });

  test('Login fallido con usuario vacío → validar mensaje de campo requerido', async ({ page }) => {
    const login = new LoginPage(page);

    await login.goto();
    // Dejo username vacio a proposito, password lo lleno para aislar la validacion
    await login.passwordInput.fill('whatever123');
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
    // Sin loguearse, intento entrar al dashboard directo
    await page.goto('/web/index.php/dashboard/index');

    await expect(page).toHaveURL(/.*\/auth\/login/);
    await expect(page.getByPlaceholder('Username')).toBeVisible();
  });
});
