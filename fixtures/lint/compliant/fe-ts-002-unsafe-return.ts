// FE-TS-002 合规：返回前收窄 unknown，函数签名承诺可信。
declare function getPayload(): ReturnType<typeof JSON.parse>;

export function readName(): string {
  const payload: unknown = getPayload();
  return typeof payload === 'string' ? payload : '';
}
