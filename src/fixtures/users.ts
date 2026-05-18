import { Page } from '@playwright/test';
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

  // El pool de empleados sin user en el demo se agota entre runs. Probamos
  // un rango amplio de iniciales hasta encontrar uno disponible. Capturamos
  // excepciones porque selectEmployee tira si la búsqueda no da matches.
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
        return username; // Éxito: el form redirigió a la lista
      }
    } catch {
      // Esta letra no funcionó (autocomplete vacío o employee tomado).
      // Intentamos la siguiente sin romper el flujo.
    }
  }

  throw new Error(
    `No se pudo crear el usuario "${username}": el pool de empleados ` +
    `sin user asignado en el demo de OrangeHRM está agotado en este momento.`,
  );
}
