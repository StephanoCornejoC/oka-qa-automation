import Ajv, { ErrorObject } from 'ajv';
import addFormats from 'ajv-formats';

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

export function validateAgainstSchema(payload: unknown, schema: object): string | null {
  const validate = ajv.compile(schema);
  if (validate(payload)) return null;
  return (validate.errors ?? []).map(formatError).join('\n');
}

function formatError(error: ErrorObject): string {
  const path = error.instancePath || '<root>';
  return `${path}: ${error.message ?? 'invalid'}`;
}
