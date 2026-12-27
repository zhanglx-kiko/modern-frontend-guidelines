// FE-TS-002 合规：传参前把 unknown 收窄到目标类型。
declare function getPayload(): ReturnType<typeof JSON.parse>;

declare function takesName(name: string): void;

export function forwardName(): void {
  const payload: unknown = getPayload();
  if (typeof payload === 'string') {
    takesName(payload);
  }
}
