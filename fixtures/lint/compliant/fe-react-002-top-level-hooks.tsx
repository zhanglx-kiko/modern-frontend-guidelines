import { useState } from 'react';

export function RuleToggleCompliant({ initialOpen }: { readonly initialOpen: boolean }) {
  // 合规：Hook 始终在组件函数顶层无条件调用（FE-REACT-002）
  const [open, setOpen] = useState(initialOpen);
  if (!open) {
    return null;
  }
  return { open, close: () => setOpen(false) };
}
