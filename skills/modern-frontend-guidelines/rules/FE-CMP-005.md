# FE-CMP-005 · Key cached results by scope and invalidate affected views

**执行摘要** 缓存键覆盖结果依赖，写入后按影响范围刷新。

> v0.1.0 · 【推荐】 · Include identity, filters, sorting and pagination in cache identity. Invalidate affected lists and summaries after writes and guard in-flight refreshes.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 按租户或用户缓存分页列表、详情与聚合计数

## 正文规定

请求层管理服务器数据快照。输入焦点、展开项、未提交的筛选草稿留在页面。只有真正影响响应的已提交参数才进入查询键，包括查看者范围、排序、页大小与游标。使用非敏感作用域标识，避免把凭据写进缓存键。

写入确认后列出受影响的详情、列表、筛选分组与总数。明确哪些立即更新、哪些标为陈旧并在再次可见时重取。退出账号时隔离或清除旧缓存，阻止迟到的旧请求重新填充。

## 验证方法

人工评审 · 仅人工评审

- 相同筛选切换账号，两次响应逆序完成，旧数据不得出现。归档一项后检查原列表、目标列表和计数，再返回未激活的旧分页。

**例外** 无需共享的短生命周期数据可以不缓存。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-SSR-001](./FE-SSR-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-005 原条款](../references/03-components-react.md#fe-cmp-005)，读到下一条规则前停止。
