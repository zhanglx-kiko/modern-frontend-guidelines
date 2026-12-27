# FE-ANG-002 · Manage teardown with Dependency Injection and DestroyRef and enable strict template type checking

**执行摘要** 通过依赖注入与 DestroyRef 管理资源释放并开启严格模板类型检查。

> v1.0.0 · 【强制】 · Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately, enable strictTemplates and check the Angular 22 Node and TypeScript baseline.

**适用** 宿主 browser/node/universal；阶段 authoring/build/ssr/client-runtime；语言 typescript (TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0))；框架 Angular 22.x

**场景信号** Angular 组件、指令与非根服务中的 RxJS Observable 订阅与浏览器资源释放；Angular 22 工程的依赖注入上下文、模板严格编译检查与工具链版本矩阵管理

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-ANG-002 原条款](../references/04-vue-angular-svelte.md#fe-ang-002)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-ANG-002`。

## 验证方法

类型检查 + 浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核对所有手动 .subscribe() 是否绑定 takeUntilDestroyed()（或在非注入上下文中显式传入 this.destroyRef），且无未释放的长生命周期订阅
- 核对 DOM 事件监听、ResizeObserver、setInterval 及第三方实例是否通过 inject(DestroyRef).onDestroy(...) 对称释放
- 核对 tsconfig.json 的 angularCompilerOptions 是否显式开启 strictTemplates: true 与 strictInjectionParameters: true，未降级关闭

**例外** 单次发出后立即 complete 的有限流（如 HttpClient 单次请求）虽不会永久泄漏内存，但在路由切换或表单重复触发导致过期回调风险时仍应取消订阅。

**关联规则** [FE-PERF-003](./FE-PERF-003.md)、[FE-ANG-001](./FE-ANG-001.md)、[FE-TS-002](./FE-TS-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
