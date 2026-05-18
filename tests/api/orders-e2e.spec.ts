import { test, expect } from '@playwright/test';
import { PetstoreClient, buildOrderPayload } from '../../src/api/petstore.client';
import { validateAgainstSchema } from '../../src/api/schema-validator';
import orderSchema from '../../src/api/schemas/order.schema.json';

test.describe('E-API-04: Flujo end-to-end encadenado', () => {
  test('POST → GET → DELETE → GET (confirmar 404)', async ({ request }) => {
    const client = new PetstoreClient(request);
    const payload = buildOrderPayload();

    await test.step('POST /store/order: crear la orden', async () => {
      const response = await client.postOrder(payload);
      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body.id).toBe(payload.id);
    });

    await test.step('GET /store/order/{id}: verificar que la orden existe', async () => {
      const response = await client.getOrder(payload.id);
      expect(response.status()).toBe(200);
      const body = await response.json();
      // Validar contrato completo: la order recién creada debe respetar
      // el schema, no solo "existir".
      expect(validateAgainstSchema(body, orderSchema)).toBeNull();
    });

    await test.step('DELETE /store/order/{id}: eliminar la orden', async () => {
      const response = await client.deleteOrder(payload.id);
      expect(response.status()).toBe(200);
    });

    await test.step('GET /store/order/{id}: confirmar 404 tras delete', async () => {
      const response = await client.getOrder(payload.id);
      expect(response.status()).toBe(404);
    });
  });
});
