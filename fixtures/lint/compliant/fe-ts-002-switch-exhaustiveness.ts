// FE-TS-002 合规：可辨识联合的 switch 穷尽全部分支，新增状态会被类型检查拦下。
export type OrderStatus = 'pending' | 'paid' | 'shipped';

export function statusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return '待支付';
    case 'paid':
      return '已支付';
    case 'shipped':
      return '已发货';
  }
}
