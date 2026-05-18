import { Locator, Page, expect } from '@playwright/test';

export class EmployeesPage {
  readonly page: Page;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly employeeIdInput: Locator;
  readonly saveButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.firstNameInput = page.getByPlaceholder('First Name');
    this.lastNameInput = page.getByPlaceholder('Last Name');
    this.employeeIdInput = page.locator('.oxd-input-group')
      .filter({ hasText: 'Employee Id' }).locator('input.oxd-input');
    this.saveButton = page.getByRole('button', { name: 'Save' });
  }

  async gotoAdd() {
    await this.page.goto('/web/index.php/pim/addEmployee');
    await expect(this.firstNameInput).toBeVisible();
  }

  async addEmployee(firstName: string, lastName: string): Promise<void> {
    await this.gotoAdd();
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);

    const uniqueId = String(Date.now()).slice(-9);
    await this.employeeIdInput.fill(uniqueId);

    await this.saveButton.click();
    await expect(this.page).toHaveURL(/\/pim\/viewPersonalDetails\//);
  }
}
