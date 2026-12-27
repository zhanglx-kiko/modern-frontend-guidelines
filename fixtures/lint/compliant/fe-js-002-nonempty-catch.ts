// 正例：catch 块里有真实处理，不是空块。
declare const report: (e: unknown) => void;
export async function load(task: () => Promise<number>): Promise<number> {
  try {
    return await task();
  } catch (e) {
    report(e);
    return 0;
  }
}
