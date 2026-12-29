---
id: FE-PERF-005
titleZh: 把输入延迟追到长任务、列表渲染或模块加载
titleEn: Locate the work behind delayed input
summaryEn: Separate download, evaluation, computation and DOM cost before splitting code, yielding or virtualizing rows.
level: 参考
chapter: '14'
domain: PERF
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
  languages:
    - html
    - css
    - javascript
    - typescript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 导入预览、大列表筛选、低端机首次打开分析面板
sources:
  - key: webdev-long-tasks
    basis: 主线程上超过 50 ms 的任务属于长任务，任务间隙给其他工作提供机会。
    boundary: 50 ms 用于诊断，不能保证单次交互达标。
  - key: lx-engineering-policy
    basis: 分片要能丢弃过期结果，代码拆分要验首次使用和加载失败。
    boundary: 短列表不必虚拟化，示例的 8 ms 只是试验起点。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 这些方案需按目标设备实测，本仓未给虚拟化或分片设统一性能门槛。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 复核样本规模、冷暖缓存、焦点是否随回收行丢失及过期提交次数。
exceptions:
  allowed: true
  summary: 短列表不必虚拟化，示例的 8 ms 只是试验起点。
  conditions:
    - 若单行本身很慢，行间让步仍无法切开单次计算
  approvalAndVerification: 例外须经评审确认性能取舍，样本与测量条件随交付报告留存。
relatedRules:
  - FE-PERF-002
  - FE-ASYNC-001
  - FE-CMP-003
  - FE-PERF-006
keywords:
  zh:
    - 长任务
    - 大列表
    - 虚拟滚动
    - 代码拆分
    - 包体积
    - 打字卡
    - 输入卡顿
    - 列表卡顿
    - 滚动卡顿
    - 点击没反应
    - 列表滚动卡
    - 一万条
    - 列表滚动
    - 滚动不流畅
    - 打字延迟
    - 输入延迟
  en:
    - long task
    - virtual list
    - code splitting
    - bundle size
---

## 正文规定

用性能时间线拆开网络等待、脚本解析执行、数据处理、布局和绘制。重计算可分片让出主线程或评估 Worker 的传输成本：Worker 适合可结构化克隆或可转移对象（ArrayBuffer 等）的大块计算，频繁小消息与大对象克隆的序列化开销可能超过收益，须实测。连续 `await Promise.resolve()` 只排微任务，不能保证给输入和绘制留出机会。切片与 yield 的具体做法（时间预算、探测与回退、先反馈再干活）以 `FE-PERF-006` 为准，本条只管定位瓶颈与 Worker/虚拟化/拆包的取舍，正例中的 yield 实现与 006 是同一份，不要两处各维护一份。切片预算（如 8ms）是帧预算内给输入与绘制留余量的工程取值，与 50ms 长任务诊断线不是同一概念：单片远小于 50ms 仍可能因连续占用而拖慢交互。

如果瓶颈是 DOM 数量，先试分页。虚拟列表按业务 ID 保存选择和焦点，核验行高变化、键盘到达与读屏体验；虚拟列表在行本身是支持该属性的角色（如 `option`/`row`/`listitem`）时，用 `aria-setsize`/`aria-posinset` 告知读屏总行数与位置；普通 `div` 行上硬加是无效 ARIA，不要加，改用可见的总数/位置文本告知，并接受页内查找（Ctrl+F）找不到未渲染行的取舍，必要时提供站内搜索替代。若首包含很少使用的导出器，可按操作动态导入，保留加载失败后的恢复入口。

## 原因与典型错误后果

把一次计算挪入微任务后，主线程仍可能处理完全部行才响应输入。拆包只减少初次下载时，用户第一次点导出可能才发现旧 chunk 已失效。

## 正例

```js
// yieldToHost 参考实现：优先 scheduler.yield（须先探测，见 FE-PERF-001），回退 setTimeout 进入下一任务
function yieldToHost() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function buildPreview(rows, isCurrent, formatRow, show, onError) {
  const result = [];
  let start = performance.now();
  try {
    for (const row of rows) {
      if (!isCurrent()) return;
      result.push(formatRow(row));
      if (performance.now() - start >= 8) {
        await yieldToHost();
        start = performance.now();
      }
    }
    if (isCurrent()) show(result);
  } catch (error) {
    // formatRow 与 show 的抛错都要有出口，不得变成未处理拒绝（与 FE-PERF-006 同口径）
    if (isCurrent()) onError(error);
  }
}
```

## 反例

```js
async function buildPreview(rows, formatRow, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve();
    result.push(formatRow(row));
  }
  show(result); // 查询已切换也覆盖新预览
}
```

## 例外与不适用条件

短列表不必虚拟化，示例的 8 ms 只是试验起点。若单行本身很慢，行间让步仍无法切开单次计算。

## 检查方式与覆盖边界

同一批长行和短行分别录制筛选中继续打字、切换查询及跨屏键盘选择。比较最长任务、响应时间、首包与按需块传输量，模拟块加载失败后检查重试。

这些方案需按目标设备实测，本仓未给虚拟化或分片设统一性能门槛。
