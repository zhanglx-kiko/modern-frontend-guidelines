// FE-SEC-001 合规：定时器传函数引用，不传代码字符串。
declare global {
  function setTimeout(handler: () => void, ms: number): number;
}
declare function tick(): void;

export function scheduleTick(): number {
  return setTimeout(() => tick(), 100);
}
