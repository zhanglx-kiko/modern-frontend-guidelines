# FE-PERF-006 · Slice long tasks and yield to the main thread, choosing the yield mechanism by availability

**执行摘要** 把长任务切成小片并让出主线程，yield 方式按浏览器可用性选。

> v1.0.0 · 【推荐】 · Break interaction-blocking work into time-boxed slices, feature-detect scheduler.yield with a setTimeout fallback, and keep stale work from committing after a yield.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 点击筛选后要处理几万行数据，按钮按下后界面半天没反应；输入框边打字边做重计算校验或高亮，INP 居高不下

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-PERF-006 原条款](../references/08-perf-security.md#fe-perf-006)，不要仅凭本卡摘录作出结论。

## 执行要求摘录

场景很具体：用户点了「筛选」，要处理三万行数据，按钮按下去像没按一样，过半秒界面才动。INP 量的是从交互到下一次绘制的整段时间，中间分三段——等主线程空出来的输入延迟、事件处理本身的耗时、处理完到画上屏幕的呈现延迟。FE-PERF-005 讲怎么把延迟追到具体工作，本条讲追到之后、留在主线程上的活怎么切。切分和让出主要救前两段；呈现延迟若来自 DOM 太大、布局太重，让出再多次也没用，那是另一笔账。

## 验证方法

人工评审 · 仅人工评审

- 在无 scheduler.yield 的浏览器（或手动关掉探测分支）上跑同一交互，确认回退路径不报错且仍能让出；requestIdleCallback 同样先探测再回退，确认无此 API 时不抛错
- 录制性能时间线，确认最长任务被切开、输入能在片间得到处理，且总时长没有因切片过细明显变长
- 切片途中切换查询或离开页面，确认过期结果不提交、未处理拒绝不出现

**例外** 单次不可分割的同步调用（如解析超大 JSON）切不开，应移入 Worker 或改流式处理，而不是在它前后假装让出。

**关联规则** [FE-PERF-001](./FE-PERF-001.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-PERF-005](./FE-PERF-005.md)、[FE-JS-004](./FE-JS-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-PERF-006 原条款](../references/08-perf-security.md#fe-perf-006)，读到下一条规则前停止。
