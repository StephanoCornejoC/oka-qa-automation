import { Locator, Page, expect } from '@playwright/test';

type UserRole = 'Admin' | 'ESS';
type UserStatus = 'Enabled' | 'Disabled';

export class UsersListPage {
  readonly page: Page;

  // Filtros
  readonly usernameFilter: Locator;
  readonly userRoleDropdown: Locator;
  readonly statusDropdown: Locator;
  readonly searchButton: Locator;
  readonly resetButton: Locator;

  // Resultados
  readonly recordsCountText: Locator;
  readonly tableRows: Locator;
  readonly noRecordsMessage: Locator;

  // Acciones del header
  readonly addButton: Locator;

  constructor(page: Page) {
    this.page = page;

    // OrangeHRM no usa <label for="..."> HTML estándar. Los inputs viven
    // dentro de divs .oxd-input-group. Para targetear el correcto, filtro
    // el grupo por su label y desde ahi bajo al input/dropdown.
    const usernameGroup = page.locator('.oxd-input-group').filter({ hasText: 'Username' });
    this.usernameFilter = usernameGroup.locator('input.oxd-input');

    const userRoleGroup = page.locator('.oxd-input-group').filter({ hasText: 'User Role' });
    this.userRoleDropdown = userRoleGroup.locator('.oxd-select-text');

    const statusGroup = page.locator('.oxd-input-group').filter({ hasText: 'Status' });
    this.statusDropdown = statusGroup.locator('.oxd-select-text');

    // El sidebar tiene un INPUT con placeholder "Search" (rol searchbox),
    // no un button. Así getByRole('button', { name: 'Search' }) es seguro.
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });

    this.recordsCountText = page.locator('.orangehrm-horizontal-padding span');
    // Acotar a las filas DENTRO del table-body para no contar cards de otros
    // componentes que puedan tener clases similares.
    this.tableRows = page.locator('.oxd-table-body .oxd-table-card');
    // OrangeHRM muestra "No Records Found" tanto en la tabla como en un
    // toast (notificación flotante). Scope al table-body para apuntar al
    // mensaje persistente, no al toast volátil que desaparece a los ~3s.
    this.noRecordsMessage = page.locator('.oxd-table-body').getByText('No Records Found');

    this.addButton = page.getByRole('button', { name: 'Add' });
  }

  async goto() {
    await this.page.goto('/web/index.php/admin/viewSystemUsers');
    // 'System Users' aparece en el page header. Uso first() porque el
    // mismo texto puede aparecer en breadcrumbs / sidebar y getByRole
    // estricto falla. first() me deja apuntar al primer match visible.
    await expect(this.page.getByText('System Users').first()).toBeVisible();
  }

  async filterByRole(role: UserRole) {
    await this.userRoleDropdown.click();
    // El listbox aparece en el body. Scope la búsqueda al listbox abierto
    // para no matchear con el mismo texto en otras partes de la página
    // (por ejemplo, "Admin" en una fila de la tabla cargada previamente).
    const openListbox = this.page.locator('[role="listbox"]');
    await openListbox.getByRole('option', { name: role, exact: true }).click();
    // Confirmamos que el dropdown se cerró y el valor quedó seleccionado
    await expect(this.userRoleDropdown).toHaveText(role);
    await this.searchButton.click();
    await this.waitForResults();
  }

  async filterByUsername(username: string) {
    await this.usernameFilter.fill(username);
    await this.searchButton.click();
    await this.waitForResults();
  }

  async waitForResults() {
    // El contador "(N) Records Found" aparece al terminar el fetch. Luego
    // esperamos que la cantidad de cards en el DOM coincida con N para
    // evitar leer la tabla mid-render.
    await expect(this.recordsCountText).toBeVisible();
    const expected = await this.getRecordsCountFromHeader();
    await expect(this.tableRows).toHaveCount(expected);
  }

  async getRecordsCountFromHeader(): Promise<number> {
    const text = (await this.recordsCountText.textContent()) ?? '';
    const match = text.match(/\((\d+)\)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  async getRowCount(): Promise<number> {
    return this.tableRows.count();
  }

  async getRolesInResults(): Promise<string[]> {
    // Lectura ATÓMICA del DOM con evaluateAll: corremos JS en el browser
    // que recorre cada fila y devuelve el texto de la 3ra celda (User Role)
    // de una sola vez. Evita races entre count() y reads posteriores
    // cuando OrangeHRM re-renderiza la tabla.
    return this.page.locator('.oxd-table-body .oxd-table-row').evaluateAll(rows =>
      rows.map(row => {
        const cells = row.querySelectorAll<HTMLElement>('.oxd-table-cell');
        return (cells[2]?.textContent ?? '').trim();
      })
    );
  }

  async openEditForRow(rowIndex: number) {
    const row = this.tableRows.nth(rowIndex);
    await row.getByRole('button').nth(1).click();
  }

  async deleteRow(rowIndex: number) {
    const row = this.tableRows.nth(rowIndex);
    await row.getByRole('button').first().click();
    await this.page.getByRole('button', { name: 'Yes, Delete' }).click();
  }
}
