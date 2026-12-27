// FE-JS-002 合规：只 throw Error 对象，保留堆栈与类型信息。
export function requireTitle(title: string): string {
  if (!title) {
    throw new Error('title is required');
  }
  return title;
}
