import { useEffect } from 'react';

export function RuleTitleSyncViolation({ ruleId }: { readonly ruleId: string }) {
  // 故意违规夹具：Effect 读取 ruleId 却遗漏依赖声明（FE-REACT-003）
  useEffect(() => {
    document.title = `规则 ${ruleId}`;
  }, []);
  return null;
}
