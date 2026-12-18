export function compareRuleRevisionUnsafe(left, right) {
  // 违规一：触发隐式类型转换的 == 比较
  const isSame = left == right;
  // 违规二：触发隐式类型转换的 != 比较
  const isDifferent = left != '0';
  return isSame && isDifferent;
}
