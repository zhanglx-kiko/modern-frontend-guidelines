/**
 * FE-JS-001 合规样例：
 * - finally 仅执行清理操作，不使用直接 return / throw / break / continue；
 * - finally 内部辅助函数自身的 return 不影响外层完成记录。
 */
export function normalizeRuleCodeSafe(rawCode, recordCleanup) {
  let normalized = '';
  try {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      throw new Error('Rule code must not be empty');
    }
    normalized = trimmed.toUpperCase();
    return normalized;
  } finally {
    const buildSummary = (value) => (value ? `done:${value}` : 'done:empty');
    recordCleanup(buildSummary(normalized));
  }
}
