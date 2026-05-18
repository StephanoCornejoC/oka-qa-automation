import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/ess.json' });

test.describe('E-UI-02: Permisos - usuario sin permisos de gestión', () => {
  test('Validar que los botones Editar/Eliminar no están visibles para un usuario sin permisos', async ({ page }) => {
    await page.goto('/web/index.php/dashboard/index');

    await expect(page.getByRole('link', { name: 'Admin', exact: true })).toHaveCount(0);

    await page.goto('/web/index.php/admin/viewSystemUsers');
    await page.waitForLoadState('networkidle');

    const tableRows = page.locator('.oxd-table-body .oxd-table-card');
    await expect(tableRows).toHaveCount(0);
  });
});
