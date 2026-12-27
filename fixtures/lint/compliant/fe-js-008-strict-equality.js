export function compareRuleRevision(left, right) {
  // 允许 smart 选项下的 == null / != null 空值检查惯用法
  if (left == null || right == null) {
    return left === right;
  }
  return left === right && typeof left === 'string';
}
