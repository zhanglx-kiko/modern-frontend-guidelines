---
id: FE-SSR-006
titleZh: Next.js 页面按异步参数解析导航目标，加载期间保留退路
titleEn: Resolve Next.js page parameters before using a navigation target
summaryEn: Await App Router page parameters, validate repeated or invalid query values and keep shared navigation usable during segment loading.
level: 推荐
chapter: '11'
domain: SSR
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: React
      version: 19.x
  metaFrameworks:
    - name: Next.js
      version: 16.x (App Router)
  scenarios:
    - 从订单列表深链接进入某一页，或在同一路由切换筛选
sources:
  - key: nextjs-page-params
    basis: App Router 页面参数是 Promise。searchParams 解析为普通对象，重复项可能为数组。
    boundary: 不适用于 Pages Router，也不把页面参数的类型套在客户端路由钩子上。
  - key: nextjs-loading
    basis: loading 文件提供路由段的等待界面。导航可以中断，共享布局依然可交互。
    boundary: 要求保留退路是可用性选择，不规定统一骨架屏。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 样板读取异步查询，但没有多路由慢导航和页码异常输入的完整测试。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 重复、空、非法和过大页码是否在直接访问和站内导航中使用同一策略？
exceptions:
  allowed: true
  summary: 无需读取请求参数的静态页面无需人为制造等待。
  conditions:
    - 分页完全由客户端负责，服务端不依赖 URL 生成不同结果。
  approvalAndVerification: 覆盖直达、前进后退和连续导航，记录目标与最终内容。
relatedRules:
  - FE-SSR-002
  - FE-REACT-002
  - FE-ASYNC-001
keywords:
  zh:
    - Next路由参数
    - 重复页码
    - 页面加载
    - 站内导航
  en:
    - Next.js searchParams
    - loading.tsx
    - route segment
    - interruptible navigation
---

## 正文规定

在 Next.js 16 App Router 服务端页面中，等待 `params` 和 `searchParams` 后再取值。明确单值、重复值、空串和越界时的处理。将解析后的目标同时用于查询、页码和选中状态，不能用路由参数代替资源授权。

慢路由可在相应段提供 `loading.tsx`：同段 `layout.tsx` 在 loading 边界之外、等待期间保持可见，嵌套段的 layout 在边界之内、会随等待被替换；把返回入口留在共享布局（边界外）才能在等待期间可用。等待新目标时不要把旧记录的操作按钮当作新记录的操作。针对失败提供重试或返回，和正常空结果分开处理。

## 原因与典型错误后果

生成代码常把旧版同步读法带到新工程，或假定服务端 `searchParams` 含有 `.get()`——服务端解析结果是普通对象（重复项为数组），只有客户端 `useSearchParams()` 返回的 `URLSearchParams` 才有 `.get()`，两者类型不要混用。另一个常见问题是接受 `parseInt('2x')`，造成界面页码与服务端过滤条件不一致。

## 正例

此界面约定页码只能出现一次，范围为 1 到 9999，缺省值为 1。`Orders` 在服务端依当前会话查询。非法参数的响应状态策略由产品约定并保持一致：本例返回普通段落（HTTP 200）提示并给返回入口；若产品约定非法目标应为 404，则改用 `notFound()`，不要同一站点两种口径混用。

```tsx
import Orders from './orders';

type Query = Record<string, string | string[] | undefined>;

export default async function Page({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Query>;
}) {
  const { id } = await params; // 路由段参数同样是 Promise，等待后校验再查询
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return (
      <p>
        目标无效，<a href="/orders">返回列表</a>
      </p>
    );
  }
  const { page = '1' } = await searchParams;
  if (typeof page !== 'string' || !/^[1-9][0-9]{0,3}$/.test(page)) {
    return (
      <p>
        页码无效，<a href="/orders">返回第一页</a>
      </p>
    );
  }
  return <Orders id={id} page={Number(page)} />;
}
```

## 反例

```tsx
const { page } = await searchParams;
const current = parseInt(String(page), 10) || 1;
return <Orders page={current} />;
```

## 例外与不适用条件

客户端页面可按 React 19 规则通过 `use` 读取传入的 Promise。多选筛选允许重复参数时应按数组处理。Pages Router 走自己的数据获取入口。

## 检查方式与覆盖边界

分别直达缺省、`?page=2`、`?page=2&page=3` 和 `?page=2x`。前两者显示第 1、2 页，后两者提示非法且不查订单。再延迟一次真实路由段请求，导航至另一段并放行旧请求，最终标题、地址和选中项必须对应最后一次导航。预取已完成时无需强求出现加载提示。
