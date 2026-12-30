# FE-PERF-005 · Locate the work behind delayed input

**执行摘要** 把输入延迟追到长任务、列表渲染或模块加载。

> v1.0.1 · 【参考】 · Separate download, evaluation, computation and DOM cost before splitting code, yielding or virtualizing rows.

**适用** 宿主 browser；阶段 authoring/client-runtime；语言 html/css/javascript/typescript

**场景信号** 导入预览、大列表筛选、低端机首次打开分析面板

## 正文规定

用性能时间线拆开网络等待、脚本解析执行、数据处理、布局和绘制。重计算可分片让出主线程或评估 Worker 的传输成本：Worker 适合可结构化克隆或可转移对象（ArrayBuffer 等）的大块计算，频繁小消息与大对象克隆的序列化开销可能超过收益，须实测。连续 `await Promise.resolve()` 只排微任务，不能保证给输入和绘制留出机会。切片与 yield 的具体做法（时间预算、探测与回退、先反馈再干活）以 `FE-PERF-006` 为准，本条只管定位瓶颈与 Worker/虚拟化/拆包的取舍，正例中的 yield 实现与 006 是同一份，不要两处各维护一份。切片预算（如 8ms）是帧预算内给输入与绘制留余量的工程取值，与 50ms 长任务诊断线不是同一概念：单片远小于 50ms 仍可能因连续占用而拖慢交互。

如果瓶颈是 DOM 数量，先试分页。虚拟列表按业务 ID 保存选择和焦点，核验行高变化、键盘到达与读屏体验；虚拟列表在行本身是支持该属性的角色（如 `option`/`row`/`listitem`）时，用 `aria-setsize`/`aria-posinset` 告知读屏总行数与位置；普通 `div` 行上硬加是无效 ARIA，不要加，改用可见的总数/位置文本告知，并接受页内查找（Ctrl+F）找不到未渲染行的取舍，必要时提供站内搜索替代。若首包含很少使用的导出器，可按操作动态导入，保留加载失败后的恢复入口。

## 验证方法

人工评审 · 仅人工评审

- 复核样本规模、冷暖缓存、焦点是否随回收行丢失及过期提交次数。

**例外** 短列表不必虚拟化，示例的 8 ms 只是试验起点。

**关联规则** [FE-PERF-002](./FE-PERF-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-CMP-003](./FE-CMP-003.md)、[FE-PERF-006](./FE-PERF-006.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-PERF-005 原条款](../references/08-perf-security.md#fe-perf-005)，读到下一条规则前停止。
