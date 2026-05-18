import { Locator, Page, expect } from '@playwright/test';

export type UserRole = 'Admin' | 'ESS';
export type UserStatus = 'Enabled' | 'Disabled';

export interface UserFormInput {
  role: UserRole;
  employeeNameSearch: string;
  status: UserStatus;
  username: string;
  password: string;
  confirmPassword?: string;
}

export class UserFormPage {
  readonly page: Page;

  readonly heading: Locator;
  readonly userRoleDropdown: Locator;
  readonly employeeNameInput: Locator;
  readonly statusDropdown: Locator;
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly confirmPasswordInput: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;
  readonly validationErrors: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.locator('h6').filter({ hasText: /User/ });

    this.userRoleDropdown = page.locator('.oxd-input-group')
      .filter({ hasText: 'User Role' }).locator('.oxd-select-text');

    this.employeeNameInput = page.locator('.oxd-autocomplete-text-input input');

    this.statusDropdown = page.locator('.oxd-input-group')
      .filter({ hasText: 'Status' }).locator('.oxd-select-text');

    this.usernameInput = page.locator('.oxd-input-group')
      .filter({ hasText: 'Username' }).locator('input.oxd-input');

    const passwordInputs = page.locator('input[type="password"]');
    this.passwordInput = passwordInputs.first();
    this.confirmPasswordInput = passwordInputs.nth(1);

    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.cancelButton = page.getByRole('button', { name: 'Cancel' });

    this.validationErrors = page.locator('.oxd-input-field-error-message');
  }

  async gotoAdd() {
    await this.page.goto('/web/index.php/admin/saveSystemUser');
    await expect(this.page.getByText('Add User').first()).toBeVisible();
  }

  async selectRole(role: UserRole) {
    await this.userRoleDropdown.click();
    const listbox = this.page.locator('[role="listbox"]');
    await listbox.getByRole('option', { name: role, exact: true }).click();
    await expect(this.userRoleDropdown).toHaveText(role);
  }

  async selectEmployee(searchText: string) {
    await this.employeeNameInput.fill(searchText);
    await expect(
      this.page.locator('.oxd-autocomplete-option').filter({ hasText: /Searching/ })
    ).toHaveCount(0);

    const firstOption = this.page.locator('.oxd-autocomplete-option').first();
    await expect(firstOption).toBeVisible();
    await firstOption.click();

    await expect(this.employeeNameInput).not.toHaveValue(searchText);
  }

  async selectStatus(status: UserStatus) {
    await this.statusDropdown.click();
    const listbox = this.page.locator('[role="listbox"]');
    await listbox.getByRole('option', { name: status, exact: true }).click();
    await expect(this.statusDropdown).toHaveText(status);
  }

  async fill(data: UserFormInput) {
    await this.selectRole(data.role);
    await this.selectEmployee(data.employeeNameSearch);
    await this.selectStatus(data.status);
    await this.usernameInput.fill(data.username);
    await this.passwordInput.fill(data.password);
    await this.confirmPasswordInput.fill(data.confirmPassword ?? data.password);
  }

  async save() {
    await this.saveButton.click();
  }

  async waitForSaveSuccess(): Promise<void> {
    const redirected = this.page.waitForURL(/\/admin\/viewSystemUsers/, { timeout: 7000 })
      .then(() => true).catch(() => false);
    const toasted = this.page.locator('.oxd-toast')
      .filter({ hasText: /Successfully Saved/i }).first()
      .waitFor({ state: 'visible', timeout: 7000 })
      .then(() => true).catch(() => false);
    const [ok1, ok2] = await Promise.all([redirected, toasted]);
    if (!ok1 && !ok2) {
      throw new Error('Form save no confirmó éxito: sin redirect ni toast "Successfully Saved".');
    }
  }

  async getValidationErrorTexts(): Promise<string[]> {
    return this.validationErrors.allTextContents();
  }
}
