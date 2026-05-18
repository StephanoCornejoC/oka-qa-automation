import { Page, expect } from '@playwright/test';
import { UserFormPage, UserFormInput } from '../pages/UserFormPage';

/**
 * Password default para usuarios creados desde tests. OrangeHRM exige:
 * >=7 chars, mayúscula, minúscula, número y carácter especial.
 */
export const defaultTestPassword = 'Tester123!';

/**
 * Construye un input completo para el form de creación, con valores por
 * defecto razonables para los campos no específicos del test. Permite
 * pisarlos vía override.
 */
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

/**
 * Crea un usuario rápido descartable. Se usa cuando el test necesita un
 * usuario existente para probar otra acción (ej. eliminar). Devuelve el
 * username creado.
 */
export async function createDisposableUser(page: Page, username: string): Promise<string> {
  const form = new UserFormPage(page);
  await form.gotoAdd();
  await form.fill(buildUserInput({ username }));
  await form.save();
  await expect(page).toHaveURL(/.*\/admin\/viewSystemUsers/);
  return username;
}
