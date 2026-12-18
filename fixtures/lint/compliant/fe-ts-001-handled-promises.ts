/**
 * FE-TS-001 合规样例：通过 await、return、显式 .catch 与 Promise.allSettled 处理全部 Promise。
 */
export async function fetchRuleTitle(ruleId: string): Promise<string> {
  return Promise.resolve(`Rule:${ruleId}`);
}

export async function loadAndReturnTitle(ruleId: string): Promise<string> {
  const title = await fetchRuleTitle(ruleId);
  return title;
}

export function forwardTitlePromise(ruleId: string): Promise<string> {
  return fetchRuleTitle(ruleId);
}

export function scheduleTitleRefresh(
  ruleId: string,
  onSuccess: (title: string) => void,
  onFailure: (reason: unknown) => void
): void {
  fetchRuleTitle(ruleId)
    .then((title) => {
      onSuccess(title);
    })
    .catch((reason: unknown) => {
      onFailure(reason);
    });
}

export async function loadBatchSafely(ids: readonly string[]): Promise<number> {
  const settled = await Promise.allSettled(ids.map((id) => fetchRuleTitle(id)));
  return settled.filter((item) => item.status === 'fulfilled').length;
}
