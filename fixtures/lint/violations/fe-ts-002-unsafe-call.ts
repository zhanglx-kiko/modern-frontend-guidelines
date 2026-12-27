// 故意违规夹具：直接调用 any 值，运行时不是函数就抛错且无类型提示（FE-TS-002，warn）
declare function getPayload(): ReturnType<typeof JSON.parse>;

export function runPayloadUnsafe(): void {
  getPayload()();
}
