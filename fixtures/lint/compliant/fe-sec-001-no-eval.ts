// FE-SEC-001 合规：外部文本按数据解析，不当代码执行。
export function parseConfig(text: string): unknown {
  return JSON.parse(text) as unknown;
}
