// 正例：动态 rel 查不到实际 token，放行靠评审确认调用方传齐 noopener noreferrer。
export const A = ({ rel }: { rel: string }) => (
  <a href="https://example.com" target="_blank" rel={rel}>
    外站
  </a>
);
