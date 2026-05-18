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

    // Employee Name es un autocomplete (no un dropdown). El input vive
    // adentro de .oxd-autocomplete-text-input.
    this.employeeNameInput = page.locator('.oxd-autocomplete-text-input input');

    this.statusDropdown = page.locator('.oxd-input-group')
      .filter({ hasText: 'Status' }).locator('.oxd-select-text');

    this.usernameInput = page.locator('.oxd-input-group')
      .filter({ hasText: 'Username' }).locator('input.oxd-input');

    // En el form solo hay 2 inputs type=password en el orden visual:
    // Password, Confirm Password. Tomarlos por índice es mas robusto que
    // filter({ hasText }) — el texto del label puede variar entre versiones
    // de OrangeHRM (saltos de linea, asteriscos, hints de validacion).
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
    // OrangeHRM muestra una opción "Searching..." mientras carga el
    // autocomplete. Si clickeamos antes de que termine, el dropdown se
    // cierra sin seleccionar nada y el input queda con el texto tipeado.
    // Esperar a que la opcion "Searching" desaparezca antes de elegir.
    await expect(
      this.page.locator('.oxd-autocomplete-option').filter({ hasText: /Searching/ })
    ).toHaveCount(0);

    const firstOption = this.page.locator('.oxd-autocomplete-option').first();
    await expect(firstOption).toBeVisible();
    await firstOption.click();

    // Sanity check: el input se actualizó con el nombre real seleccionado,
    // no quedó con el texto que tipeamos.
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

  async getValidationErrorTexts(): Promise<string[]> {
    return this.validationErrors.allTextContents();
  }
}
