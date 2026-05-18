import { test, expect } from '@playwright/test';
import { PetstoreClient, buildOrderPayload } from '../../src/api/petstore.client';
import { validateAgainstSchema } from '../../src/api/schema-validator';
import orderSchema from '../../src/api/schemas/order.schema.json';

test.describe('E-API-01: GET /store/order/{orderId}', () => {
  test('GET con ID válido → HTTP 200 y validar estructura completa del body', async ({ request }) => {
    const client = new PetstoreClient(request);
    const payload = buildOrderPayload();

    // Pre-condición: crear la orden para tener algo que recuperar.
    // El test no asume data pre-existente en el demo.
    await client.postOrder(payload);

    const response = await client.getOrder(payload.id);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.id).toBe(payload.id);
    expect(body.petId).toBe(payload.petId);
    expect(body.quantity).toBe(payload.quantity);
    expect(body.status).toBe(payload.status);
    expect(body.complete).toBe(payload.complete);
  });

  test('GET con ID inexistente → HTTP 404 y validar mensaje de error', async ({ request }) => {
    const client = new PetstoreClient(request);
    // Un ID muy alto que estadísticamente no existe en el demo
    const nonExistentId = 999_999_999;

    const response = await client.getOrder(nonExistentId);
    expect(response.status()).toBe(404);

    const body = await response.json();
    // Petstore devuelve { code, type, message } en errores
    expect(body).toHaveProperty('message');
    expect(body.message).toMatch(/not found/i);
  });

  test('Validar contrato de respuesta con JSON Schema (campos obligatorios y tipos)', async ({ request }) => {
    const client = new PetstoreClient(request);
    const payload = buildOrderPayload();
    await client.postOrder(payload);

    const response = await client.getOrder(payload.id);
    expect(response.status()).toBe(200);

    const body = await response.json();
    const validationError = validateAgainstSchema(body, orderSchema);
    // Si el schema falla, validationError es un string con los problemas
    // — aparece directamente en el reporte HTML. Si pasa, es null.
    expect(validationError).toBeNull();
  });
});
