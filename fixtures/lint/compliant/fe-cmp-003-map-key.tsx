// FE-CMP-003 合规：map 元素与 Fragment 都带业务稳定 key。
import { Fragment } from 'react';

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
      {rows.map((row) => (
        <Fragment key={row.id}>
          <h3>{row.title}</h3>
        </Fragment>
      ))}
    </div>
  );
}
