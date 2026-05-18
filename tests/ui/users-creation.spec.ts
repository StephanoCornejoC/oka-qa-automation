import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { DashboardPage } from '../../src/pages/DashboardPage';
import { UserFormPage } from '../../src/pages/UserFormPage';
import { UsersListPage } from '../../src/pages/UsersListPage';
import { adminUser } from '../../src/fixtures/credentials';
import { buildUserInput, defaultTestPassword } from '../../src/fixtures/users';

test.describe.configure({ mode: 'serial', retries: 2 });
test.describe('E-UI-03: Creación de usuario - validación completa', () => {
  test('Creación exitosa con todos los campos válidos → validar que el usuario aparece en la búsqueda posterior', async ({ page }) => {
    const form = new UserFormPage(page);
    const users = new UsersListPage(page);
    const newUsername = `created_${Date.now()}`;

    await form.gotoAdd();
    await form.fill(buildUserInput({ username: newUsername }));
    await form.save();

    await expect(page).toHaveURL(/.*\/admin\/viewSystemUsers/);

    // Búsqueda posterior: el usuario tiene que aparecer en la tabla
    await users.filterByUsername(newUsername);
    expect(await users.getRowCount()).toBe(1);
  });

  test('Campos obligatorios vacíos → validar mensajes de validación por campo', async ({ page }) => {
    const form = new UserFormPage(page);

    await form.gotoAdd();
    await form.save();

    const errors = await form.getValidationErrorTexts();
    // Esperamos al menos 5 mensajes 'Required' (User Role, Employee Name,
    // Status, Username, Password). El de Confirm Password también aparece
    // cuando dejas el de Password vacío.
    const requiredCount = errors.filter((e) => e.trim() === 'Required').length;
    expect(requiredCount).toBeGreaterThanOrEqual(5);
  });

  test('Username ya existente → validar mensaje de error de duplicado', async ({ page }) => {
    const form = new UserFormPage(page);

    await form.gotoAdd();
    // Username 'Admin' siempre existe en el demo
    await form.fill(buildUserInput({ username: adminUser.username }));
    await form.save();

    // Mensaje específico que muestra OrangeHRM
    await expect(page.getByText('Already exists')).toBeVisible();
  });

  test('Contraseñas que no coinciden → validar mensaje específico', async ({ page }) => {
    const form = new UserFormPage(page);

    await form.gotoAdd();
    await form.fill(buildUserInput({
      username: `mismatch_${Date.now()}`,
      password: 'Tester123!',
      confirmPassword: 'OtherPass456!',
    }));
    await form.save();

    await expect(page.getByText('Passwords do not match')).toBeVisible();
  });

  test('Usuario creado puede hacer login (flujo end-to-end cross-escenario)', async ({ page, context }) => {
    const form = new UserFormPage(page);
    const login = new LoginPage(page);
    const dashboard = new DashboardPage(page);
    const newUsername = `e2e_${Date.now()}`;

    // 1) Crear el usuario logueado como admin
    await form.gotoAdd();
    await form.fill(buildUserInput({ username: newUsername, password: defaultTestPassword }));
    await form.save();
    await expect(page).toHaveURL(/.*\/admin\/viewSystemUsers/);

    // 2) Limpiar la sesión del admin antes de loguear con el nuevo user
    await context.clearCookies();
    await login.goto();

    // 3) Loguearse con las nuevas credenciales
    await login.login(newUsername, defaultTestPassword);

    // 4) Validar que llegó al dashboard
    await dashboard.expectLoaded();
  });
});
