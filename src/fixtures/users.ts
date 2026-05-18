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
 *
 * Recibe `employeeSearch` opcional (default 'a') porque el pool de
 * empleados sin user en el demo se va agotando entre runs. Si el
 * employee elegido ya tiene user, el Save falla — reintentamos con
 * letras distintas hasta encontrar uno disponible.
 */
export async function createDisposableUser(
  page: Page,
  username: string,
  employeeSearch = 'a',
): Promise<string> {
  const form = new UserFormPage(page);
  await form.gotoAdd();
  await form.fill(buildUserInput({ username, employeeNameSearch: employeeSearch }));
  await form.save();

  // Si el Save no redirige, hubo un error de validación. En el demo el
  // motivo más probable es que el empleado ya tiene user asignado.
  // Reintentar con otra letra (e, i, o, u) para tomar otro empleado.
  const fallbacks = ['e', 'i', 'o', 'u'];
  for (const next of fallbacks) {
    if (!page.url().includes('saveSystemUser')) break;
    await form.gotoAdd();
    await form.fill(buildUserInput({ username, employeeNameSearch: next }));
    await form.save();
  }

  await expect(page).toHaveURL(/.*\/admin\/viewSystemUsers/);
  return username;
}
