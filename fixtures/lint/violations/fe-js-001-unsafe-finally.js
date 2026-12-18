/**
 * FE-JS-001 教学违规样例：故意在 finally 中编写直接 return 与直接 throw。
 * 预期由 ESLint `no-unsafe-finally` 精准报出 2 条 error 诊断，且无其他诊断或语法错误。
 */
export function overwriteReturnInFinally(rawCode) {
  try {
    if (!rawCode) {
      throw new Error('Missing rule code');
    }
    return rawCode.toUpperCase();
  } finally {
    return 'STALE_FALLBACK';
  }
}

export function overwriteExceptionInFinally(rawCode) {
  try {
    return rawCode.toUpperCase();
  } finally {
    throw new Error('Cleanup failure masked original outcome');
  }
}
