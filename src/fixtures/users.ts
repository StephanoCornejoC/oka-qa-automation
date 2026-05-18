import { Page } from '@playwright/test';
import { UserFormPage, UserFormInput } from '../pages/UserFormPage';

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
  employeeSearch = 'a',
): Promise<string> {
  const form = new UserFormPage(page);

  const fallbacks = [
    employeeSearch, 'e', 'i', 'o', 'u',
    'j', 'm', 's', 'b', 'c', 'd', 'r', 't', 'l', 'p',
  ];

  for (const letter of fallbacks) {
    try {
      await form.gotoAdd();
      await form.fill(buildUserInput({ username, employeeNameSearch: letter }));
      await form.save();
      if (!page.url().includes('saveSystemUser')) {
        return username;
      }
    } catch {}
  }

  throw new Error(
    `No se pudo crear el usuario "${username}": ` +
    `el pool de empleados sin user asignado en el demo está agotado.`,
  );
}
