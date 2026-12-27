// 故意违规夹具：受控 value 无 onChange 又无 readOnly，输入被锁死（FE-REACT-005）
export function NameFieldUnsafe({ name }: { readonly name: string }) {
  return (
    <div>
      <input value={name} />
      <textarea value={name} />
    </div>
  );
}
