// FE-TS-002 合规：外部载荷以 unknown 进入，收窄后再用。
declare function getPayload(): ReturnType<typeof JSON.parse>;

export function readPayload(): unknown {
  const payload: unknown = getPayload();
  return payload;
}
