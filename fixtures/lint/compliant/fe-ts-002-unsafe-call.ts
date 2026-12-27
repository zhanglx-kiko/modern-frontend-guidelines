// FE-TS-002 合规：先确认是函数再调用未知载荷。
declare function getPayload(): ReturnType<typeof JSON.parse>;

export function runPayload(): void {
  const payload: unknown = getPayload();
  if (typeof payload === 'function') {
    (payload as () => void)();
  }
}
