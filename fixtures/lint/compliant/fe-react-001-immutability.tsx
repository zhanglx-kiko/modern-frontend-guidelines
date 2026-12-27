// FE-REACT-001 合规：派生新对象渲染，不改 props。
export function UserCard({ user }: { readonly user: { readonly name: string } }) {
  const display = { ...user, name: user.name.trim() };
  return <p>{display.name}</p>;
}
