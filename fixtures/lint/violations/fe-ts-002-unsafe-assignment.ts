// 故意违规夹具：any 载荷直接赋值扩散，后续使用全部逃逸类型检查（FE-TS-002，warn）
declare function getPayload(): ReturnType<typeof JSON.parse>;

export const payload = getPayload();
