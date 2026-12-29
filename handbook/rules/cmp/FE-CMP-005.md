---
id: FE-CMP-005
titleZh: 缓存键覆盖结果依赖，写入后按影响范围刷新
titleEn: Key cached results by scope and invalidate affected views
summaryEn: Include identity, filters, sorting and pagination in cache identity. Invalidate affected lists and summaries after writes and guard in-flight refreshes.
level: 推荐
chapter: '06'
domain: CMP
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 按租户或用户缓存分页列表、详情与聚合计数
sources:
  - key: tanstack-query-keys
    basis: TanStack Query v5 建议把查询函数依赖且影响结果的变量纳入键。
    boundary: 各缓存实现对对象、数组和散列的处理不同。
  - key: tanstack-query-invalidation
    basis: 失效可标记陈旧并触发特定活动查询重取。
    boundary: 不代表所有条目立即获得最新结果。
  - key: lx-engineering-policy
    basis: 把查看者范围和写入影响显式纳入缓存设计。
    boundary: 不要求安装本条引用的框架。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未安装示例所述查询库，键和前缀为设计示例，匹配和重取行为需对照实际实现；切账号时迟到请求是否回填缓存尤其要按所用库版本实测。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 相同筛选切换账号，两次响应逆序完成，旧数据不得出现。归档一项后检查原列表、目标列表和计数，再返回未激活的旧分页。
exceptions:
  allowed: true
  summary: 无需共享的短生命周期数据可以不缓存。
  conditions:
    - 完全公开且与身份无关的字典可共享，仍应约定刷新和版本策略。
  approvalAndVerification: 列出影响响应的变量及其失效触发器。
relatedRules:
  - FE-CMP-006
  - FE-CMP-001
  - FE-ASYNC-001
  - FE-SSR-001
  - FE-CMP-007
keywords:
  zh:
    - 缓存失效
    - 查询键
    - 切换账号
    - 列表刷新
    - 脏数据
  en:
    - cache invalidation
    - query key
    - refetch
    - stale count
    - account switch
---

## 正文规定

请求层管理服务器数据快照。输入焦点、展开项、未提交的筛选草稿留在页面。只有真正影响响应的已提交参数才进入查询键，包括查看者范围、排序、页大小与游标；筛选字段须逐项入键，漏掉任一筛选字段都会让不同查询共享结果。使用非敏感作用域标识，避免把凭据写进缓存键；搜索文本原文入键可能含敏感内容，键会进入日志与持久化缓存时须评估脱敏或只存摘要。

写入确认后列出受影响的详情、列表、筛选分组与总数；乐观写入（`FE-CMP-006`）的失效时机须约定：确认后失效是默认，乐观时先失效会让待确认状态被重取结果覆盖。明确哪些立即更新、哪些标为陈旧并在再次可见时重取。退出账号时隔离或清除旧缓存，阻止迟到的旧请求重新填充；已移除查询的在途请求迟到后是否会重新写入缓存，取决于所用库与版本，须按实际实现验证，不能只靠移除动作假定安全，必要时在响应提交点核对查看者作用域仍为当前账号。

## 原因与典型错误后果

只更新当前行看似正确，移到“已归档”后，“待处理”总数和其他页仍显示旧记录。只按页码缓存，则切换组织后可能瞬间展示上个组织的数据。

## 正例

```ts
// textKey 是搜索文本入键的形态：非敏感文本可用原文，可能含敏感内容时传摘要，调用方按敏感性决定，
// 不要默认把原文写进会进日志与持久化缓存的键
type Query = { textKey: string; sort: string; size: number; cursor: string | null };

export function pageKey(viewerScope: string, q: Query) {
  return ['reports', viewerScope, q.textKey, q.sort, q.size, q.cursor] as const;
}
// 对按数组前缀失效的缓存，写入后可匹配此查看范围的全部列表。
export const listsToRefresh = (viewerScope: string) => ['reports', viewerScope] as const;
export const detailKey = (viewerScope: string, id: string) =>
  ['reports', viewerScope, 'detail', id] as const;
export const countsKey = (viewerScope: string) => ['reports', viewerScope, 'counts'] as const;

// 写入确认后列全影响范围：详情、全部列表前缀、计数，缺一处就会留下旧数
export function keysToRefresh(viewerScope: string, id: string) {
  return [detailKey(viewerScope, id), listsToRefresh(viewerScope), countsKey(viewerScope)] as const;
}

// 切账号：先取消旧作用域在途请求，再移除其缓存；迟到响应提交前还要核对作用域仍是当前账号，
// 因为已移除查询的迟到结果是否回填取决于所用库实现，不能只靠移除
export interface ScopedCache {
  cancelByPrefix(prefix: readonly unknown[]): Promise<void>;
  removeByPrefix(prefix: readonly unknown[]): void;
}
export async function onAccountSwitch(cache: ScopedCache, oldScope: string): Promise<void> {
  await cache.cancelByPrefix(['reports', oldScope]);
  cache.removeByPrefix(['reports', oldScope]);
}
export const isCurrentScope = (responseScope: string, currentScope: string): boolean =>
  responseScope === currentScope;
```

## 反例

```ts
export function pageKey(page: number) {
  return ['reports', page]; // 不同用户、查询和排序共享同一结果
}
```

## 例外与不适用条件

无需共享的短生命周期数据可以不缓存。完全公开且与身份无关的字典可共享，仍应约定刷新和版本策略。

## 检查方式与覆盖边界

相同筛选切换账号，两次响应逆序完成，旧数据不得出现。归档一项后检查原列表、目标列表和计数，再返回未激活的旧分页。

本仓未安装示例所述查询库，键和前缀为设计示例，匹配和重取行为需对照实际实现；切账号时迟到请求是否回填缓存尤其要按所用库版本实测。
