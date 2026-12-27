// 故意违规夹具：渲染期直接改 props 对象，父级数据被悄悄污染（FE-REACT-001）
export function UserCardUnsafe({ user }: { user: { name: string } }) {
  user.name = user.name.trim();
  return <p>{user.name}</p>;
}
