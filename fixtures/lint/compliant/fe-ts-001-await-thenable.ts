// FE-TS-001 合规：只 await 真正的 Promise。
export async function loadTitle(): Promise<string> {
  const title = await Promise.resolve('规则标题');
  return title;
}
