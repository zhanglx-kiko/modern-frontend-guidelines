# FE-SSR-007 · Refresh dependent SSR views after a confirmed write

**执行摘要** 写入确认后按数据依赖刷新列表、详情与汇总。

> v1.0.1 · 【推荐】 · Map a confirmed mutation to the affected paths, keys or load dependencies. Keep refresh failures separate from write failures.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；元框架 Next.js 16.x (App Router)/Nuxt 4.x/SvelteKit 3.x

**场景信号** 保存后详情已变，返回列表、角标或汇总页仍显示旧数据

## 正文规定

先核对写入的业务回执，列出会变化的详情、筛选结果、总数与汇总。按各自的数据读取方式刷新，验证更新后的版本。已确认保存但读回失败时提示“已保存，列表刷新失败”，提供只读重试。写入结果未知时先查证，不能以刷新动作本身判定写入成功。

- Next.js App Router 的 `revalidatePath` 只能在 Server Action 或 Route Handler 中调用，禁止写进 Server Component 渲染期间（会报错）；传动态路由模式（如 `'/blog/[slug]'`）时须传第二个参数 `type`（`'page'` 或 `'layout'`）才能命中，具体路径不需 `type`。其他路径复用同一数据时，另行核对共享标签：Next.js 16 的 `revalidateTag` 必须传第二个参数 profile（如 `revalidateTag(tag, 'max')`，单参旧签名已弃用、TypeScript 下报错）；写入后要自己立刻看到新值，用仅 Server Action 可调用的 `updateTag(tag)`，不要拿 `revalidateTag` 冒充即时失效。Route Handler 标记路径并不代表浏览器已经取到新值：服务端失效解决“下次读取取新值”，当前浏览器已打开页面的即时更新靠 `router.refresh()` 或客户端数据失效，两者分工不要混淆。
- Nuxt 优先刷新已取得的异步数据实例，需要跨组件刷新时用与读取端一致的键。不要对每个局部变更都全站重取。
- SvelteKit 使用自定义读取器时，可在 `load` 中登记依赖，客户端使同一标识失效；`invalidate` 来自 `$app/navigation`，只能在客户端调用，服务端模块误引会报错，须把调用点放在浏览器事件/回调中并标注边界。确认默认表单增强是否已经刷新，避免重复执行。

## 验证方法

人工评审 · 仅人工评审

- 哪些路由或异步键展示同一笔写入？写已确认但读回失败时，恢复入口会不会重复写入？

**例外** 没有派生消费者且服务端返回权威快照时，可直接替换当前视图。

**关联规则** [FE-SSR-003](./FE-SSR-003.md)、[FE-SSR-004](./FE-SSR-004.md)、[FE-API-002](./FE-API-002.md)、[FE-UX-001](./FE-UX-001.md)、[FE-SSR-001](./FE-SSR-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-SSR-007 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-007)，读到下一条规则前停止。
