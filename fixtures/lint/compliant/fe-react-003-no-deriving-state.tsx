// FE-REACT-003 合规：全名在渲染期直接派生，不经 Effect 同步进 state。
export function FullName({ first, last }: { readonly first: string; readonly last: string }) {
  const full = `${first} ${last}`;
  return <p>{full}</p>;
}
