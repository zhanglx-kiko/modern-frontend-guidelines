// 故意违规夹具：直接读 any 载荷的成员，字段拼写错误也无人拦（FE-TS-002，warn）
declare function getPayload(): ReturnType<typeof JSON.parse>;

export function readCodeUnsafe(): unknown {
  return getPayload().code as unknown;
}
