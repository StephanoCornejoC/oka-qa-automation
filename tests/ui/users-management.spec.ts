import { test, expect } from '@playwright/test';
import { UsersListPage } from '../../src/pages/UsersListPage';
import { adminUser } from '../../src/fixtures/credentials';
import { createDisposableUser } from '../../src/fixtures/users';

test.describe.configure({ mode: 'serial', retries: 2 });
test.describe('E-UI-02: Gestión de usuarios - filtros y acciones', () => {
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

    await users.filterByUsername(adminUser.username);
    expect(await users.getRowCount()).toBeGreaterThanOrEqual(1);

    await users.openEditForRow(0);

    await expect(page).toHaveURL(/.*\/admin\/saveSystemUser\/.+/);
    await expect(page.getByRole('heading', { name: 'Edit User' })).toBeVisible();
    const usernameInput = page.locator('.oxd-input-group').filter({ hasText: 'Username' }).locator('input.oxd-input');
    await expect(usernameInput).toHaveValue(adminUser.username);
  });

  test('Filtro sin resultados (username inexistente) → validar mensaje "No Records Found"', async ({ page }) => {
    const users = new UsersListPage(page);
    await users.goto();

    await users.filterByUsername('xxx_user_que_no_existe_xxx');

    await expect(users.noRecordsMessage).toBeVisible();
    expect(await users.getRowCount()).toBe(0);
  });

  test('Acción Eliminar sobre un usuario → validar confirmación y desaparición del registro', async ({ page }) => {
    test.setTimeout(90_000);

    const users = new UsersListPage(page);
    await users.goto();

    let targetUsername = '';
    for (const prefix of ['tmp_del_', 'created_', 'mismatch_', 'e2e_', 'user_', 'ess_']) {
      await users.filterByUsername(prefix);
      if (await users.getRowCount() > 0) {
        targetUsername = await users.getUsernameForRow(0);
        break;
      }
    }

    if (!targetUsername) {
      targetUsername = `tmp_del_${Date.now()}`;
      await createDisposableUser(page, targetUsername);
      await users.goto();
      await users.filterByUsername(targetUsername);
    }

    expect(await users.getRowCount()).toBeGreaterThanOrEqual(1);

    await users.deleteRow(0);

    await users.filterByUsername(targetUsername);
    expect(await users.getRowCount()).toBe(0);
  });
});
