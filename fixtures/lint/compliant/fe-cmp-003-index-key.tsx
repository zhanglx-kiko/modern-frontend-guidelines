// FE-CMP-003 合规：key 用业务稳定 ID，不用 map 下标。
export interface RuleRow {
  readonly id: string;
  readonly title: string;
}

export function RuleList({ rows }: { readonly rows: readonly RuleRow[] }) {
  return (
    <div>
      {rows.map((row) => (
        <p key={row.id}>{row.title}</p>
      ))}
    </div>
  );
}
