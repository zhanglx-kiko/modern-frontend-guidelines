// 故意违规夹具：写请求不带 signal，慢网下无超时也无法取消（FE-API-002）
declare function fetch(
  url: string,
  init?: Record<string, unknown>
): Promise<unknown>;

export async function createOrderUnsafe(): Promise<unknown> {
  return fetch('/api/orders', { method: 'POST', body: '{}' });
}

export async function deleteOrderUnsafe(): Promise<unknown> {
  return fetch('/api/orders/1', { method: 'DELETE' });
}
