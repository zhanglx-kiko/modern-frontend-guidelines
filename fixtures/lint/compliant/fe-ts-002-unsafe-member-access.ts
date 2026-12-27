// FE-TS-002 合规：unknown 载荷先做对象与字段收窄。
declare function getPayload(): ReturnType<typeof JSON.parse>;

export function readCode(): unknown {
  const payload: unknown = getPayload();
  if (typeof payload === 'object' && payload !== null && 'code' in payload) {
    return (payload as { code: unknown }).code;
  }
  return null;
}
