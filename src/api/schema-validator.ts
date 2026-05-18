import Ajv, { ErrorObject } from 'ajv';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

/**
 * Valida un payload contra un JSON Schema. Si falla, devuelve un string
 * con los errores formateados. Si pasa, devuelve null.
 *
 * Devolvemos un string en lugar de tirar excepción para que el test
 * pueda usar expect(validationResult).toBeNull() — el mensaje del error
 * se ve directamente en el reporte HTML, no enterrado en un stack.
 */
export function validateAgainstSchema(payload: unknown, schema: object): string | null {
  const validate = ajv.compile(schema);
  if (validate(payload)) return null;
  return (validate.errors ?? []).map(formatError).join('\n');
}

function formatError(error: ErrorObject): string {
  const path = error.instancePath || '<root>';
  return `${path}: ${error.message ?? 'invalid'}`;
}
