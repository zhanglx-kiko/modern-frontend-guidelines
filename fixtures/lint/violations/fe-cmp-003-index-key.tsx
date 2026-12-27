// 故意违规夹具：key 直接用 map 下标，排序/插入后行状态串位（FE-CMP-003，warn）
export interface RuleRow {
  readonly id: string;
  readonly title: string;
}

export function RuleListUnsafe({ rows }: { readonly rows: readonly RuleRow[] }) {
  return (
    <div>
      {rows.map((row, index) => (
        <p key={index}>{row.title}</p>
      ))}
      {rows.map((row, i) => (
        <span key={i}>{row.title}</span>
      ))}
    </div>
  );
}
