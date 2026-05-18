import { Locator, Page, expect } from '@playwright/test';

type UserRole = 'Admin' | 'ESS';

export class UsersListPage {
  readonly page: Page;

  readonly usernameFilter: Locator;
  readonly userRoleDropdown: Locator;
  readonly statusDropdown: Locator;
  readonly searchButton: Locator;
  readonly resetButton: Locator;

  readonly recordsCountText: Locator;
  readonly tableRows: Locator;
  readonly noRecordsMessage: Locator;

  readonly addButton: Locator;

  constructor(page: Page) {
    this.page = page;

    const usernameGroup = page.locator('.oxd-input-group').filter({ hasText: 'Username' });
    this.usernameFilter = usernameGroup.locator('input.oxd-input');

    const userRoleGroup = page.locator('.oxd-input-group').filter({ hasText: 'User Role' });
    this.userRoleDropdown = userRoleGroup.locator('.oxd-select-text');

    const statusGroup = page.locator('.oxd-input-group').filter({ hasText: 'Status' });
    this.statusDropdown = statusGroup.locator('.oxd-select-text');

    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.resetButton = page.getByRole('button', { name: 'Reset' });

    this.recordsCountText = page.locator('.orangehrm-horizontal-padding span');
    this.tableRows = page.locator('.oxd-table-body .oxd-table-card');
    this.noRecordsMessage = page.getByText('No Records Found').first();

    this.addButton = page.getByRole('button', { name: 'Add' });
  }

  async goto() {
    await this.page.goto('/web/index.php/admin/viewSystemUsers');
    await expect(this.page.getByText('System Users').first()).toBeVisible();
  }

  async filterByRole(role: UserRole) {
    await this.userRoleDropdown.click();
    const openListbox = this.page.locator('[role="listbox"]');
    await openListbox.getByRole('option', { name: role, exact: true }).click();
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
    await this.page.waitForLoadState('networkidle');
    await expect(this.recordsCountText).toBeVisible();
    const expected = await this.getRecordsCountFromHeader();
    const PAGE_SIZE = 50;
    const expectedInDom = Math.min(expected, PAGE_SIZE);
    await expect(this.tableRows).toHaveCount(expectedInDom);
  }

  async getRecordsCountFromHeader(): Promise<number> {
    const text = (await this.recordsCountText.textContent()) ?? '';
    const match = text.match(/\((\d+)\)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  async getRowCount(): Promise<number> {
    return this.tableRows.count();
  }

  async getUsernameForRow(rowIndex: number): Promise<string> {
    const row = this.tableRows.nth(rowIndex);
    return (await row.locator('.oxd-table-cell').nth(1).textContent())?.trim() ?? '';
  }

  async getRolesInResults(): Promise<string[]> {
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
