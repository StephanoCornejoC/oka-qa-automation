import { Page } from '@playwright/test';
import { UserFormPage, UserFormInput } from '../pages/UserFormPage';
import { EmployeesPage } from '../pages/EmployeesPage';

export const defaultTestPassword = 'Tester123!';

export function buildUserInput(overrides: Partial<UserFormInput> = {}): UserFormInput {
  return {
    role: 'ESS',
    employeeNameSearch: 'a',
    status: 'Enabled',
    username: `user_${Date.now()}`,
    password: defaultTestPassword,
    ...overrides,
  };
}

export async function createDisposableUser(
  page: Page,
  username: string,
): Promise<string> {
  const stamp = Date.now();
  const firstName = `TestEmp${stamp}`;
  const lastName = `QA${stamp}`;

  const employees = new EmployeesPage(page);
  await employees.addEmployee(firstName, lastName);

  const form = new UserFormPage(page);
  await form.gotoAdd();
  await form.fill(buildUserInput({ username, employeeNameSearch: firstName }));
  await form.save();
  await form.waitForSaveSuccess();

  return username;
}
