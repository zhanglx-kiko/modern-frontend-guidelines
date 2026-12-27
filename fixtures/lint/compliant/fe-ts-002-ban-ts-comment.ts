// FE-TS-002 合规：确有前提时用带说明的 @ts-expect-error，前提失效会自动报错提醒。
// @ts-expect-error 教学夹具：故意用字符串冒充数字验证抑制注释口径
export const countFromText: number = '42';
