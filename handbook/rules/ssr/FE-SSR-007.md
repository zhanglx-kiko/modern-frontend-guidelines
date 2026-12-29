---
id: FE-SSR-007
titleZh: 写入确认后按数据依赖刷新列表、详情与汇总
titleEn: Refresh dependent SSR views after a confirmed write
summaryEn: Map a confirmed mutation to the affected paths, keys or load dependencies. Keep refresh failures separate from write failures.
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
  frameworks: []
  metaFrameworks:
    - name: Next.js
      version: 16.x (App Router)
    - name: Nuxt
      version: 4.x
    - name: SvelteKit
      version: 3.x
  scenarios:
    - 保存后详情已变，返回列表、角标或汇总页仍显示旧数据
sources:
  - key: nextjs-revalidate-path
    basis: revalidatePath 针对服务端路径。Route Handler 标记后在后续访问时重验，其他路径上的同一数据需要单独考虑。
    boundary: 仅针对 App Router，不能假定不同入口和其他页面同时更新。
  - key: nuxt-refresh-data
    basis: 可用 refreshNuxtData 按键触发刷新，持有原实例时优先用对应 refresh。
    boundary: 刷新 Nuxt 数据并不自动清理上游代理缓存。
  - key: sveltekit-load-and-lib
    basis: load 可用 depends 声明依赖，客户端使用匹配的 invalidate 使相关加载函数重跑。
    boundary: 用于当前页面的加载依赖，不能替代服务端缓存清理。
  - key: sveltekit-form-actions
    basis: SvelteKit 默认表单增强在成功后执行失效处理。
    boundary: 自定义回调需要核对是否保留了默认行为，避免重复刷新。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 样板的服务端清单校验无持久化写入，不能证明业务写入和跨页刷新。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 哪些路由或异步键展示同一笔写入？写已确认但读回失败时，恢复入口会不会重复写入？
exceptions:
  allowed: true
  summary: 没有派生消费者且服务端返回权威快照时，可直接替换当前视图。
  conditions:
    - 没有其他路由、缓存条目或统计依赖该变更。
  approvalAndVerification: 说明覆盖的消费者，保存后直达、后退并触发一次读取失败。
relatedRules:
  - FE-SSR-003
  - FE-SSR-004
  - FE-API-002
  - FE-UX-001
  - FE-SSR-001
keywords:
  zh:
    - 保存后列表没更新
    - 缓存失效
    - 汇总过期
    - 写后回读
  en:
    - stale list after save
    - invalidate
    - refreshNuxtData
    - revalidatePath
    - read after write
---

## 正文规定

先核对写入的业务回执，列出会变化的详情、筛选结果、总数与汇总。按各自的数据读取方式刷新，验证更新后的版本。已确认保存但读回失败时提示“已保存，列表刷新失败”，提供只读重试。写入结果未知时先查证，不能以刷新动作本身判定写入成功。

- Next.js App Router 的 `revalidatePath` 只能在 Server Action 或 Route Handler 中调用，禁止写进 Server Component 渲染期间（会报错）；传动态路由模式（如 `'/blog/[slug]'`）时须传第二个参数 `type`（`'page'` 或 `'layout'`）才能命中，具体路径不需 `type`。其他路径复用同一数据时，另行核对共享标签：Next.js 16 的 `revalidateTag` 必须传第二个参数 profile（如 `revalidateTag(tag, 'max')`，单参旧签名已弃用、TypeScript 下报错）；写入后要自己立刻看到新值，用仅 Server Action 可调用的 `updateTag(tag)`，不要拿 `revalidateTag` 冒充即时失效。Route Handler 标记路径并不代表浏览器已经取到新值：服务端失效解决“下次读取取新值”，当前浏览器已打开页面的即时更新靠 `router.refresh()` 或客户端数据失效，两者分工不要混淆。
- Nuxt 优先刷新已取得的异步数据实例，需要跨组件刷新时用与读取端一致的键。不要对每个局部变更都全站重取。
- SvelteKit 使用自定义读取器时，可在 `load` 中登记依赖，客户端使同一标识失效；`invalidate` 来自 `$app/navigation`，只能在客户端调用，服务端模块误引会报错，须把调用点放在浏览器事件/回调中并标注边界。确认默认表单增强是否已经刷新，避免重复执行。

## 原因与典型错误后果

一张待审批订单完成审批后，详情状态变了，还应离开待审批列表并减少角标。若失效范围只含详情路径，运营人员返回队列时还可能重复操作。

## 正例

SvelteKit 页面和布局的两个读取函数分别登记 `depends('orders:queue')`。下面是页面端的例子，`readQueue` 对当前身份做授权并返回最小字段。

```ts
// +page.server.ts
import type { PageServerLoad } from './$types';
import { readQueue } from './queue.server';

export const load: PageServerLoad = async ({ depends, locals }) => {
  depends('orders:queue');
  // 只传最小身份字段，不整包传 locals（协同 FE-SSR-001/004）
  return { queue: await readQueue({ tenantId: locals.tenantId, userId: locals.userId }) };
};
```

浏览器在收到审批成功回执后触发刷新。调用方还需核对页面的加载结果与回执版本，失败时只重试读取。

```ts
// 仅客户端调用（浏览器事件回调中）；服务端模块禁止导入 $app/navigation
import { invalidate } from '$app/navigation';

export function refreshQueue() {
  return invalidate('orders:queue');
}
```

## 反例

当前页只声明了 `depends('orders:queue')`，刷新详情标识不会命中队列，列表仍是旧数据：

```ts
// 违规：失效标识与 load 中 depends 登记的标识不一致，队列不会重跑
await invalidate('orders:detail');
// 合规对照：await invalidate('orders:queue');
```

## 例外与不适用条件

没有持久写入的格式校验无需广播失效。允许延迟一致的报表应标明统计截止点和刷新条件，不能将旧版本说成当前版本。

## 检查方式与覆盖边界

用同一订单同时观察详情、队列和角标。确认审批只提交一次，再让首次队列读回失败。点击重试应新增读取且不增加审批请求。恢复后订单从队列移除，角标减少一，后退和刷新结果一致。需要接入真实业务读写路径验证。
