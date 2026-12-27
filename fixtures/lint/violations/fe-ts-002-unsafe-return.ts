// 故意违规夹具：any 直接冒充 string 返回，调用方按签名信任却拿到任意值（FE-TS-002，warn）
declare function getPayload(): ReturnType<typeof JSON.parse>;

export function readNameUnsafe(): string {
  return getPayload();
}
