// 故意违规夹具：日期-only 字符串按 UTC 午夜解析，本地时区差一天（FE-JS-006）
export const birthdayUnsafe = new Date('2026-01-01');
