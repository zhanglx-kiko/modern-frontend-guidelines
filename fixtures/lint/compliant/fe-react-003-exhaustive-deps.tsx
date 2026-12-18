import { useEffect } from 'react';

export function RuleTitleSyncCompliant({ ruleId }: { readonly ruleId: string }) {
  // 合规：Effect 完整声明响应式依赖 [ruleId] 并提供清理逻辑（FE-REACT-003）
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `规则 ${ruleId}`;
    return () => {
      document.title = prevTitle;
    };
  }, [ruleId]);
  return null;
}
