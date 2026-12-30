# FE-ANG-001 · Express derived state with Angular Signals and pure computed(), avoiding cascading signal writes inside effect()

**执行摘要** 使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态。

> v1.0.1 · 【强制】 · Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript (TypeScript 6.0 (strict, &gt;=6.0.0 &lt;6.1.0))；框架 Angular 22.x

**场景信号** Angular 组件、指令与服务中的响应式状态与派生值建模；将 Signals 状态同步到浏览器存储、Canvas、日志或第三方非响应式库

## 正文规定

1. **以最小权威 `signal()` 搭配纯 `computed()` 建模状态**：
   - 组件与服务应仅将无法推导的源数据存为 `signal()`（或组件 `input()`），在 Signals 模型内需要共享或缓存的同步筛选结果、聚合计数和视图映射使用纯 `computed()` 声明。简单模板表达式可以直接读取，已有表单校验状态不必再镜像一份；
   - `computed()` 的计算函数必须保持纯净无副作用，禁止在其中发起异步请求、修改 DOM、调用 `.set()`/`.update()` 写入其他 signal 或原地修改源数组（如 `.sort()`）。
2. **禁止在 `effect()` 中无保护写入状态造成级联更新**：
   - 不得为了“把信号 A 的变化同步给信号 B”而编写 `effect(() => this.b.set(derive(this.a())))`；
   - 若某状态需要随源信号变化自动重置、同时又允许用户局部修改（例如切换分类后默认选中第一条，但用户可切换选中项），应使用 `linkedSignal()` 表达，而不是在 `effect()` 中手动 `.set()`；
   - 严禁多个 `effect()` 互相读写彼此监听的信号形成循环调度。
3. **将 `effect()` 严格限定于非响应式外部世界同步并注册清理**：
   - `effect()` 仅用于把 Signals 状态同步至无法感知 Signals 的外部 API（如 `localStorage`、原生 DOM/Canvas 绘图、第三方图表/编辑器实例、受控审计日志）；
   - 若 `effect()` 创建了定时器、监听器或外部资源，必须通过 `effect((onCleanup) => { ... onCleanup(() => { ... }); })` 注册对称清理函数。
4. **封装写权限与不可变更新**：服务内维护的 `WritableSignal` 应声明为 `private readonly`，通过 `.asReadonly()` 向组件暴露只读视图；更新对象/数组信号时通过 `.set()` 或 `.update()` 返回新引用，确保变更检测与相等性判定可预测。`.asReadonly()` 隐藏写入方法，但不深度冻结对象。对含数组的服务还要限制元素的修改入口。

## 验证方法

人工评审 · 仅人工评审

- 核对所有可由现有 signal/input 推导的展示值是否使用纯 computed()，不存在额外定义冗余 writable signal 再由 effect() 同步写入的写法
- 核对每个 computed() 计算函数是否纯净无副作用，且未原地修改源数组或源对象
- 核对所有 effect() 是否仅面向非响应式外部系统（如 localStorage、DOM/Canvas、第三方 SDK），且内部持有外部句柄时是否使用 onCleanup 注册清理函数

**例外** 当需要把状态单向同步到外部非响应式世界，或派生状态本身允许局部临时覆写时，应按场景选用带清理的 effect() 或 linkedSignal()，而非在 effect() 中无保护互写状态。

**关联规则** [FE-CMP-001](./FE-CMP-001.md)、[FE-ANG-002](./FE-ANG-002.md)、[FE-ANG-006](./FE-ANG-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ANG-001 原条款](../references/04-vue-angular-svelte.md#fe-ang-001)，读到下一条规则前停止。
