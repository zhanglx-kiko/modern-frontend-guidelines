// 故意违规夹具：@ts-ignore 无说明地压掉类型错误，前提变化也无人发现（FE-TS-002）
// @ts-ignore
export const countFromTextUnsafe: number = '42';
