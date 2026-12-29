---
id: FE-API-003
titleZh: 让筛选、排序与翻页共用同一查询条件
titleEn: Keep filters, ordering and continuation tokens in the same query
summaryEn: Carry a cursor only within its query. Reset pagination when the query changes and use the API’s end signal even for short or empty pages.
level: 强制
chapter: '12'
domain: API
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 按时间筛选的订单列表和支持游标续查的搜索结果
sources:
  - key: google-aip-158
    basis: Google AIP-158 约定页令牌不透明，允许短页或空页后继续返回令牌，除页大小外续查参数须一致。
    boundary: 这是一种接口约定。末页标记、页大小变化和过期策略以业务接口为准。
  - key: lx-engineering-policy
    basis: 将查询条件、可见范围与翻页位置一起维护，重置无效位置，避免跨条件混页。
    boundary: 唯一排序键及快照稳定性需要服务端协作，前端去重无法补回遗漏项。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 手工核对请求序列、实际响应与列表记录，仓库未接入分页服务。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 切换条件后的第一个请求是否仍携带旧游标？
    - 空页有下一页标记时，用户能否继续？
exceptions:
  allowed: true
  summary: 页号、偏移量和续查令牌不互相换算。
  conditions:
    - 接口声明允许沿用游标调整每页数量时可保留位置。
  approvalAndVerification: 核对分页契约并用相同排序值跨页的记录复查。
relatedRules:
  - FE-ASYNC-001
  - FE-UX-005
  - FE-API-001
keywords:
  zh:
    - 游标分页
    - 空页续查
    - 列表筛选
    - 稳定排序
    - 清空筛选
    - 末页
    - 分页查询
    - 筛选条件
    - 翻页
    - 下一页没了
    - 列表跳页
  en:
    - cursor pagination
    - query filters
    - sort order
    - page token
    - empty page
---

## 正文规定

把筛选、排序字段及方向、可见数据范围和分页位置组成一次查询。改变条件或清空筛选时，先将页号归到约定起点或取消游标，再发新请求。旧数据、总数和选择范围按新条件一起核对，迟到响应按 `FE-ASYNC-001` 处理。

- 页号接口要约定从 0 还是 1 开始。若删除使末页越界，按新总数请求合法页，避免无限回退。总数缺失或只是估计值时，不显示虚构的精确页数。
- 游标接口按原值传回服务端发出的令牌，禁止拆解拼装。按契约判断末页。令牌过期时保留条件，提示从头刷新，不能把新首页接在旧结果之后。同一查询内连续出现重复令牌应停止自动加载并报告异常；已见令牌集合属于这一次查询，换条件就换新集合，不得用模块级全局集合跨查询判重——新查询合法返回相同令牌字符串会被误报，续查失败后用同一令牌重试也会被自己拦下。
- 数据可变时与服务端约定稳定的次序，例如 `createdAt DESC, id DESC`。要求全量不重不漏的导出另约快照边界，唯一排序本身无法冻结期间的增删。

## 原因与典型错误后果

按时间排序时，多笔订单可能落在同一秒。换筛选后沿用上一组的续查位置，会跳过新结果的前几页。页面看似有数据，用户却无法找到刚创建的订单。

## 正例

此接口约定缺少 `next` 或其值为 `null` 时结束，否则为非空令牌。输入已按 `FE-API-001` 解析。明确传递允许的查询字段可以避免把旧位置混回去。已见令牌集合随查询条件创建：条件一变就新建分页器、丢弃旧集合；令牌在续查请求成功后才登记，请求失败时可用同一令牌重试；调用方漏调确认、直接拿下一页续查时，分页器把上一枚令牌补登记，不让它逃出判重。

```ts
// 筛选、排序、页大小与可见范围共同组成一次查询；本例无可见范围维度时须注明，
// 有则一并入 Filter。改页大小能否沿用游标按契约决定（见例外），默认视为新查询。
type Filter = {
  state: 'open' | 'paid';
  order: 'newest' | 'oldest';
  pageSize: number;
};
function firstPage({ state, order, pageSize }: Filter) {
  return { state, order, pageSize };
}
// 已见令牌集合属于一次查询：换筛选/排序/页大小就新建分页器，旧集合随之丢弃，
// 绝不能放模块级全局跨查询共享。令牌在续查请求成功后才登记（confirmPage），
// 请求失败时用同一令牌重试不会被自己拦下。
function createPager(query: Filter) {
  if (!Number.isInteger(query.pageSize) || query.pageSize <= 0) {
    throw new RangeError('pageSize 须为正整数');
  }
  const seenCursors = new Set<string>();
  let pendingCursor: string | null = null;
  return {
    first: () => firstPage(query),
    continuePage(page: { next?: string | null }) {
      if (page.next == null) {
        // 已到末页：上一枚待确认令牌的续查显然已成功，登记后收尾
        if (pendingCursor !== null) {
          seenCursors.add(pendingCursor);
          pendingCursor = null;
        }
        return null;
      }
      // 空串/空白令牌不是有效游标，按契约异常处理，不得原样传回
      if (page.next.trim().length === 0) {
        throw new Error('分页令牌为空，响应不符合契约');
      }
      // 同一查询内重复令牌停载并报告异常，防止自动加载死循环
      if (seenCursors.has(page.next)) {
        throw new Error('分页令牌重复，已停止自动加载');
      }
      if (pendingCursor !== null && pendingCursor !== page.next) {
        // 调用方没调 confirmPage 就拿下一页来续查，说明上一枚令牌的请求已成功
        // 并产出了这一页，先把它登记为已用，别让它日后重复出现时查不出来
        seenCursors.add(pendingCursor);
      }
      // 与待确认令牌相同：续查失败后的重试，原样重发同一请求，不算重复
      pendingCursor = page.next;
      return { ...firstPage(query), cursor: page.next };
    },
    // 续查请求成功拿到响应后调用：此时才把令牌登记为已用
    confirmPage() {
      if (pendingCursor !== null) {
        seenCursors.add(pendingCursor);
        pendingCursor = null;
      }
    }
  };
}
```

## 反例

```js
// 换了订单状态却复用上一页的游标，且错误地将不足 20 行当成末页。
const changed = { ...previousRequest, state: 'paid' };
const atEnd = response.rows.length < 20;
```

## 例外与不适用条件

本地完整小集合可在内存中排序分页。服务端若按 AIP-158 支持续查时改变页大小，可保留令牌。不能据此推断另一个接口也支持。

## 检查方式与覆盖边界

给第一页返回空数组和有效令牌，下一页返回两条时间相同的记录。核对续查请求带原令牌且两条记录均可达。切换筛选后再放回旧请求，核对新请求不带旧令牌、列表和计数不回退。此项需要有对应契约的服务联调。
