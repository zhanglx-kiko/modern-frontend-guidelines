// FE-REACT-005 合规：受控 value 配 onChange 同步回写，只读展示显式 readOnly。
declare function handleNameChange(value: string): void;

export function NameField({ name }: { readonly name: string }) {
  return (
    <div>
      <input value={name} onChange={(event) => handleNameChange(event.target.value)} />
      <input value={name} readOnly />
      <input defaultValue={name} />
    </div>
  );
}
