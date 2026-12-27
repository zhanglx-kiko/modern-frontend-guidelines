// 故意违规夹具：组件内定义组件，每次渲染都是新类型导致子树重挂载丢状态（FE-REACT-001）
export function RuleRowUnsafe({ title }: { readonly title: string }) {
  function RowLabel() {
    return <p>{title}</p>;
  }
  return <RowLabel />;
}
