// 故意违规夹具：setTimeout 传字符串等价于 eval（FE-SEC-001）
declare global {
  function setTimeout(handler: string | (() => void), ms: number): number;
}

export function scheduleTickUnsafe(): number {
  return setTimeout('tick()', 100);
}
