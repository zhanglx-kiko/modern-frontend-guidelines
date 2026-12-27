// FE-SEC-001 合规：跳转用 https 链接，页内动作改用 button。
declare function openHelp(): void;

export function HelpLinks() {
  return (
    <div>
      <a href="https://example.com/help">帮助中心</a>
      <button type="button" onClick={openHelp}>
        打开帮助
      </button>
    </div>
  );
}
