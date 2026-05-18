import { test, expect } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { UsersListPage } from '../../src/pages/UsersListPage';
import { adminUser } from '../../src/fixtures/credentials';

// describe.serial: los tests comparten estado en el demo (creamos/borramos
// un usuario en el test de Eliminar) y el demo público de OrangeHRM tiene
// rate limiting cuando entran muchos requests en paralelo.
// retries: 2 mitiga el net::ERR_ABORTED esporadico del demo publico.
test.describe.configure({ mode: 'serial', retries: 2 });
test.describe('E-UI-02: Gestión de usuarios - filtros y acciones', () => {
  test.beforeEach(async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(adminUser.username, adminUser.password);
  });

  test('Filtrar usuarios por rol Admin → validar que solo se muestran usuarios con ese rol', async ({ page }) => {
    const users = new UsersListPage(page);
    await users.goto();

    await users.filterByRole('Admin');

    const rolesFound = await users.getRolesInResults();
    expect(rolesFound.length).toBeGreaterThan(0);
    for (const role of rolesFound) {
      expect(role).toBe('Admin');
    }
  });

  test('Acción Editar sobre un usuario → validar que el formulario se abre con los datos correctos', async ({ page }) => {
    const users = new UsersListPage(page);
    await users.goto();

    // Filtro por el admin para tener un row predecible
    await users.filterByUsername(adminUser.username);
    expect(await users.getRowCount()).toBeGreaterThanOrEqual(1);

    await users.openEditForRow(0);

    await expect(page).toHaveURL(/.*\/admin\/saveSystemUser\/.+/);
    await expect(page.getByRole('heading', { name: 'Edit User' })).toBeVisible();
    // El campo Username debe venir precargado con 'Admin'
    const usernameInput = page.locator('.oxd-input-group').filter({ hasText: 'Username' }).locator('input.oxd-input');
    await expect(usernameInput).toHaveValue(adminUser.username);
  });

  test('Acción Eliminar sobre un usuario → validar confirmación y desaparición del registro', async ({ page }) => {
    const users = new UsersListPage(page);
    await users.goto();

    // Para no eliminar un usuario real, primero creamos uno descartable.
    // Esto cubre tambien el espíritu de "test independiente" — no asumo
    // que existe un usuario X que voy a borrar.
    const throwawayUsername = `tmp_${Date.now()}`;
    await createDisposableUser(page, throwawayUsername);

    await users.goto();
    await users.filterByUsername(throwawayUsername);
    expect(await users.getRowCount()).toBe(1);

    await users.deleteRow(0);

    // Modal cerro, search se mantiene → tabla queda vacía
    await expect(users.noRecordsMessage).toBeVisible();
  });

  test('Filtro sin resultados (username inexistente) → validar mensaje "No Records Found"', async ({ page }) => {
    const users = new UsersListPage(page);
    await users.goto();

    // El reto pide 'rol inexistente' pero el filtro de rol es un dropdown
    // con valores fijos (Admin/ESS). Para conseguir cero resultados, uso
    // un username inventado. La intención del escenario (validar el mensaje
    // de no-results) se preserva.
    await users.filterByUsername('xxx_user_que_no_existe_xxx');

    await expect(users.noRecordsMessage).toBeVisible();
    expect(await users.getRowCount()).toBe(0);
  });

  test.skip('Validar que los botones Editar/Eliminar no están visibles para un usuario sin permisos', async () => {
    // SKIP intencional: requiere un usuario con rol ESS (Employee Self-
    // Service). Lo habilitamos en la Fase 4 después de crear ese usuario
    // en el test de E-UI-03 y reusar storageState para loguearnos con él.
  });
});

// Helper local para crear un usuario rápido. Vive acá porque solo este
// archivo lo usa por ahora. Si en E-UI-03 se vuelve a usar, se mueve a
// src/fixtures/users.ts.
async function createDisposableUser(page: import('@playwright/test').Page, username: string) {
  await page.goto('/web/index.php/admin/saveSystemUser');
  await page.locator('.oxd-input-group').filter({ hasText: 'User Role' }).locator('.oxd-select-text').click();
  await page.getByRole('option', { name: 'ESS', exact: true }).click();

  // Employee Name es un autocomplete. Tipeo 'a' y elijo el primero que aparezca.
  const empNameInput = page.locator('.oxd-autocomplete-text-input input');
  await empNameInput.fill('a');
  await page.locator('.oxd-autocomplete-option').first().click();

  await page.locator('.oxd-input-group').filter({ hasText: 'Status' }).locator('.oxd-select-text').click();
  await page.getByRole('option', { name: 'Enabled', exact: true }).click();

  await page.locator('.oxd-input-group').filter({ hasText: 'Username' }).locator('input.oxd-input').fill(username);

  const passwordGroups = page.locator('.oxd-input-group').filter({ hasText: /^Password/ });
  await passwordGroups.first().locator('input[type="password"]').fill('Throwaway123!');
  const confirmGroup = page.locator('.oxd-input-group').filter({ hasText: 'Confirm Password' });
  await confirmGroup.locator('input[type="password"]').fill('Throwaway123!');

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page).toHaveURL(/.*\/admin\/viewSystemUsers/);
}
