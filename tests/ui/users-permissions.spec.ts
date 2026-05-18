import { test, expect } from '@playwright/test';

// Este spec corre como un usuario con rol ESS (Employee Self Service) —
// el cual NO tiene permisos para gestionar usuarios. Overrideamos el
// storageState global (que es del admin) con el del ESS generado en
// tests/setup/ess.setup.ts.
test.use({ storageState: 'playwright/.auth/ess.json' });

test.describe('E-UI-02: Permisos - usuario sin permisos de gestión', () => {
  test('Validar que los botones Editar/Eliminar no están visibles para un usuario sin permisos', async ({ page }) => {
    // El reto pide validar que los botones Edit/Delete no se ven para
    // alguien sin permisos. En OrangeHRM eso se materializa de DOS formas
    // que validamos en este test:
    //
    // 1) El item "Admin" del sidebar no aparece para un ESS — sin esa
    //    entrada el usuario no tiene como llegar a la gestión.
    // 2) Si intenta acceder directo a /admin/viewSystemUsers (deep link),
    //    OrangeHRM lo redirige fuera o renderiza vacío. En ningún caso
    //    debe ver una fila de la tabla con botones.

    await page.goto('/web/index.php/dashboard/index');

    // 1) El sidebar para un ESS NO tiene el link "Admin"
    await expect(page.getByRole('link', { name: 'Admin', exact: true })).toHaveCount(0);

    // 2) Intento de acceso directo: no debemos ver filas con botones de
    //    acción. tableRows usa el selector .oxd-table-body .oxd-table-card
    //    — ya sea porque la página redirige o porque está vacía, no debe
    //    haber cards visibles.
    await page.goto('/web/index.php/admin/viewSystemUsers');
    await page.waitForLoadState('networkidle');

    const tableRows = page.locator('.oxd-table-body .oxd-table-card');
    await expect(tableRows).toHaveCount(0);
  });
});
