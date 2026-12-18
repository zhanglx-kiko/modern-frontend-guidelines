import { useState } from 'react';

export function RuleToggleViolation({ enabled }: { readonly enabled: boolean }) {
  // 故意违规夹具：在条件分支内部调用 Hook（FE-REACT-002）
  if (enabled) {
    const [open] = useState(true);
    return open;
  }
  return false;
}
