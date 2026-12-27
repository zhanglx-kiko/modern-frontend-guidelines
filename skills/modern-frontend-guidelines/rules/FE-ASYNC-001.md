# FE-ASYNC-001 · Prevent stale asynchronous responses from overwriting active view state

**执行摘要** 过期异步结果不得覆盖当前有效状态。

> v1.0.0 · 【强制】 · In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state.

**适用** 宿主 browser/universal；阶段 client-runtime/test；语言 typescript/javascript (ES2022+)

**场景信号** 单视图展示最近一次有效选择或查询结果的异步加载；详情面板快速切换、搜索联想与筛选刷新

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-ASYNC-001 原条款](../references/06-api-async.md#fe-async-001)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-ASYNC-001`。

## 执行要求摘录

`FE-VUE-002` 中每次侦听回调各自创建的 `active` 也可充当代次令牌。条件是新一轮开始前与作用域退出时使上一轮永久失效，且成功、失败、收尾均验证本轮令牌。多轮共享一个可重新置真的标志会让早期请求再次生效。单独调用取消 API 同样不足以证明代次正确。

**把一次查询的所有可见结果放在同一代。** 筛选、排序、页码或身份任一变化都可能使旧结果失效。响应头到达后，解析正文和补充查询仍可能耗时。在最后一次等待之后、写入列表、总数、错误、忙碌状态或播报之前重新校验代次。

## 验证方法

单元测试 + 浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 确认状态更新前同时核对请求序号或等效的独立代次令牌，而非仅比较实体 ID（防止 A -&gt; B -&gt; A 连续切换时早期 A 冒充新 A）
- 确认 catch 与 finally 分支同样受当前请求代次守卫，避免旧请求失败覆盖新成功结果或错误关闭新请求的加载态
- 确认用户清空选择、关闭面板或切换路由时使旧令牌失效并取消在途请求，阻断迟到响应回填

**例外** 本条不适用于本身要求保留全部独立结果、按服务端版本合并或排队顺序执行的并发业务场景。

**关联规则** [FE-API-001](./FE-API-001.md)、[FE-UX-001](./FE-UX-001.md)、[FE-TEST-001](./FE-TEST-001.md)、[FE-API-002](./FE-API-002.md)、[FE-VUE-002](./FE-VUE-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
