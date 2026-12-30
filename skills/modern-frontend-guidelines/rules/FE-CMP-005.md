# FE-CMP-005 · Key cached results by scope and invalidate affected views

**执行摘要** 缓存键覆盖结果依赖，写入后按影响范围刷新。

> v1.0.1 · 【推荐】 · Include identity, filters, sorting and pagination in cache identity. Invalidate affected lists and summaries after writes and guard in-flight refreshes.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 按租户或用户缓存分页列表、详情与聚合计数

## 正文规定

请求层管理服务器数据快照。输入焦点、展开项、未提交的筛选草稿留在页面。只有真正影响响应的已提交参数才进入查询键，包括查看者范围、排序、页大小与游标；筛选字段须逐项入键，漏掉任一筛选字段都会让不同查询共享结果。使用非敏感作用域标识，避免把凭据写进缓存键；搜索文本原文入键可能含敏感内容，键会进入日志与持久化缓存时须评估脱敏或只存摘要。

写入确认后列出受影响的详情、列表、筛选分组与总数；乐观写入（`FE-CMP-006`）的失效时机须约定：确认后失效是默认，乐观时先失效会让待确认状态被重取结果覆盖。明确哪些立即更新、哪些标为陈旧并在再次可见时重取。退出账号时隔离或清除旧缓存，阻止迟到的旧请求重新填充；已移除查询的在途请求迟到后是否会重新写入缓存，取决于所用库与版本，须按实际实现验证，不能只靠移除动作假定安全，必要时在响应提交点核对查看者作用域仍为当前账号。

## 验证方法

人工评审 · 仅人工评审

- 相同筛选切换账号，两次响应逆序完成，旧数据不得出现。归档一项后检查原列表、目标列表和计数，再返回未激活的旧分页。

**例外** 无需共享的短生命周期数据可以不缓存。

**关联规则** [FE-CMP-006](./FE-CMP-006.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-SSR-001](./FE-SSR-001.md)、[FE-CMP-007](./FE-CMP-007.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-CMP-005 原条款](../references/03-components-react.md#fe-cmp-005)，读到下一条规则前停止。
