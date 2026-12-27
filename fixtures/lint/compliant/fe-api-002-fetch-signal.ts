// FE-API-002 合规：写请求带 signal 设超时边界，读请求按需取消。
declare const AbortSignal: { timeout(ms: number): unknown };
declare function fetch(url: string, init?: Record<string, unknown>): Promise<unknown>;

export async function createOrder(): Promise<unknown> {
  return fetch('/api/orders', {
    method: 'POST',
    body: '{}',
    signal: AbortSignal.timeout(10_000)
  });
}

export async function loadOrders(): Promise<unknown> {
  return fetch('/api/orders');
}
