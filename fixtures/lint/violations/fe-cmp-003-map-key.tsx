// 故意违规夹具：map 元素缺 key、裸 Fragment 无法带 key，行状态按位置串位（FE-CMP-003）
export interface RuleRow {
  readonly id: string;
  readonly title: string;
}

export function RuleListUnsafe({ rows }: { readonly rows: readonly RuleRow[] }) {
  return (
    <div>
      {rows.map((row) => (
        <p>{row.title}</p>
      ))}
      {rows.map((row) => (
        <>
          <h3>{row.title}</h3>
        </>
      ))}
    </div>
  );
}
