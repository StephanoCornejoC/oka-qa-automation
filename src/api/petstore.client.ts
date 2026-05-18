import { APIRequestContext, APIResponse } from '@playwright/test';

export interface OrderPayload {
  id: number;
  petId: number;
  quantity: number;
  shipDate: string;
  status: 'placed' | 'approved' | 'delivered';
  complete: boolean;
}

export class PetstoreClient {
  private static readonly BASE_PATH = '/v2';

  constructor(private readonly request: APIRequestContext) {}

  getOrder(orderId: number): Promise<APIResponse> {
    return this.request.get(`${PetstoreClient.BASE_PATH}/store/order/${orderId}`);
  }

  postOrder(order: OrderPayload): Promise<APIResponse> {
    return this.request.post(`${PetstoreClient.BASE_PATH}/store/order`, { data: order });
  }

  deleteOrder(orderId: number): Promise<APIResponse> {
    return this.request.delete(`${PetstoreClient.BASE_PATH}/store/order/${orderId}`);
  }
}

/**
 * Genera un payload válido de Order. Usa Date.now() para que el id sea
 * único por corrida y no se choque con datos residuales del demo.
 * Petstore conserva las orders con id entre 1 y 10 pre-cargadas — usar
 * un id fuera de ese rango (timestamp) garantiza que el POST crea uno
 * realmente nuevo.
 */
export function buildOrderPayload(overrides: Partial<OrderPayload> = {}): OrderPayload {
  const now = Date.now();
  return {
    id: now,
    petId: 1,
    quantity: 1,
    shipDate: new Date().toISOString(),
    status: 'placed',
    complete: false,
    ...overrides,
  };
}
