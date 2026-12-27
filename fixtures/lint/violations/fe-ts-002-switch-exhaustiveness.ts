// 故意违规夹具：switch 漏掉 shipped 分支，新增状态会静默落入兜底文案（FE-TS-002）
export type OrderStatus = 'pending' | 'paid' | 'shipped';

export function statusLabelUnsafe(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return '待支付';
    case 'paid':
      return '已支付';
  }
  return '未知状态';
}
