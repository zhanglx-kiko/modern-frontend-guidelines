// 正例：catch 里记录原因并给降级值，不静默吞错。
declare const report: (e: unknown) => void;
export const fallback = (p: Promise<number>): Promise<number> =>
  p.catch((e: unknown) => {
    report(e);
    return 0;
  });
