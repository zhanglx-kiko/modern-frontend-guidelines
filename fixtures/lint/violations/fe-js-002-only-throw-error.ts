// 故意违规夹具：throw 字符串/普通对象，丢失堆栈且 catch 方无法按类型分流（FE-JS-002）
export function requireTitleUnsafe(title: string): string {
  if (!title) {
    throw 'title is required';
  }
  if (title.length > 100) {
    throw { code: 'TITLE_TOO_LONG' };
  }
  return title;
}
