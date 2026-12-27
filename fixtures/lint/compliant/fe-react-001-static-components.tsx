// FE-REACT-001 合规：子组件定义在模块顶层，身份稳定不重挂载。
function RowLabel({ title }: { readonly title: string }) {
  return <p>{title}</p>;
}

export function RuleRow({ title }: { readonly title: string }) {
  return <RowLabel title={title} />;
}
