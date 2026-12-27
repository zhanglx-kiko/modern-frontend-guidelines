---
id: FE-PERF-006
titleZh: 把长任务切成小片并让出主线程，yield 方式按浏览器可用性选
titleEn: Slice long tasks and yield to the main thread, choosing the yield mechanism by availability
summaryEn: Break interaction-blocking work into time-boxed slices, feature-detect scheduler.yield with a setTimeout fallback, and keep stale work from committing after a yield.
level: 推荐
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
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 点击筛选后要处理几万行数据，按钮按下后界面半天没反应
    - 输入框边打字边做重计算校验或高亮，INP 居高不下
sources:
  - key: mdn-scheduler-yield
    basis: scheduler.yield() 返回一个 Promise，等待它会把后续代码排到后续任务里执行，期间浏览器可以先处理输入等待办工作；默认优先级为 user-visible 且续延任务进入同优先级的优先队列，只有在 scheduler.postTask() 任务内调用时才继承该任务的优先级与中止信号；MDN 要求用 globalThis.scheduler?.yield 做特性探测。
    boundary: 该 API 在 MDN 标为 Limited availability、非 Baseline，核验日兼容数据为 Chrome/Edge 129+、Firefox 142+，Safari 尚不支持；让出只给浏览器处理输入与绘制的机会，不保证某次绘制一定发生，也切不开单个不可分割的同步调用。
  - key: webdev-long-tasks
    basis: 主线程上超过 50 ms 的任务属于长任务，会推迟输入处理；把长任务拆开、在片间让出主线程，输入才有机会插进来。
    boundary: 50 ms 是诊断线不是切片预算；切片多细要按目标设备实测，片太细时调度开销本身会拖慢总时长。
  - key: whatwg-event-loop
    basis: 微任务检查点处理队列直到清空，渲染另有调度条件；await 已完成 Promise 只排微任务，不保证绘制或输入处理机会。
    boundary: 不能由一次 await 推断页面已绘制。MessageChannel/setTimeout/rAF 之间的选择口径为本条 LX 约定。
  - key: lx-engineering-policy
    basis: 切片须带时间预算与过期检查，让出后恢复时先确认任务仍是当前意图再继续或提交；先给用户可见反馈再做重活，反馈与重活不要挤在同一个同步块里。
    boundary: 纯计算且数据可转移时 Worker 往往更合适（见 FE-PERF-005）；本条管的是留在主线程上的工作怎么切、怎么让。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未在真实设备上测 INP 切片效果，切片预算与 yield 回退的实际收益须在目标应用用性能记录与现场数据验收。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 在无 scheduler.yield 的浏览器（或手动关掉探测分支）上跑同一交互，确认回退路径不报错且仍能让出；requestIdleCallback 同样先探测再回退，确认无此 API 时不抛错
    - 录制性能时间线，确认最长任务被切开、输入能在片间得到处理，且总时长没有因切片过细明显变长
    - 切片途中切换查询或离开页面，确认过期结果不提交、未处理拒绝不出现
exceptions:
  allowed: true
  summary: 单次不可分割的同步调用（如解析超大 JSON）切不开，应移入 Worker 或改流式处理，而不是在它前后假装让出。
  conditions:
    - 总耗时本就远低于一帧的工作不必切片，逐项 yield 只增加调度开销
    - 可延后且可丢弃的后台工作可用 requestIdleCallback，但须先探测（Safari 不支持，裸调用会抛错）并带 timeout 上限，不能无限期等空闲；无此 API 时回退 setTimeout
  approvalAndVerification: 例外须以性能记录说明瓶颈不在可切片的主线程工作上，并留存目标设备的测量条件。
relatedRules:
  - FE-PERF-001
  - FE-PERF-002
  - FE-PERF-005
  - FE-JS-004
keywords:
  zh:
    - INP
    - 长任务拆分
    - scheduler.yield
    - 让出主线程
    - 输入延迟
    - 时间切片
    - 微任务
    - MessageChannel
  en:
    - INP
    - long task
    - scheduler.yield
    - yield to main thread
    - input delay
    - time slicing
    - microtask
    - MessageChannel
---

## 正文规定

场景很具体：用户点了「筛选」，要处理三万行数据，按钮按下去像没按一样，过半秒界面才动。INP 量的是从交互到下一次绘制的整段时间，中间分三段——等主线程空出来的输入延迟、事件处理本身的耗时、处理完到画上屏幕的呈现延迟。FE-PERF-005 讲怎么把延迟追到具体工作，本条讲追到之后、留在主线程上的活怎么切。切分和让出主要救前两段；呈现延迟若来自 DOM 太大、布局太重，让出再多次也没用，那是另一笔账。

1. **按时间切，不按条数切。** 每片给一个时间预算，片内逐项处理、超时就让出。预算取多少没有标准答案：50ms 是长任务的诊断线，单片贴着 50ms 切，输入照样要等近 50ms；实践中常从 8–16ms 起步再按低端机实测调整，这只是试验起点不是规范值。反过来也别逐项 yield——每让出一次都要排一个新任务，活没干多少，调度开销先把总时长撑长了。
2. **yield 方式先探测、必回退。** `scheduler.yield()` 是目前最顺手的让出方式：等它返回时后续代码已经排进后续任务，浏览器在这中间能先处理排队中的输入；它的续延任务还会排在同优先级普通任务前面，恢复得比 `setTimeout` 回退快。但它还不是 Baseline——核验时 Chrome/Edge 129+、Firefox 142+ 有，Safari 没有。直接裸调用 `scheduler.yield()` 在 Safari 上会当场抛错，所以必须先探测 `globalThis.scheduler?.yield`，没有就回退到 `setTimeout(resolve, 0)`，或用 `MessageChannel` 排宏任务（无定时器钳制，但端口用完要关，别靠 GC，Node 里不关会挂住进程）。回退路径排在任务队列尾部、嵌套定时器还可能被钳制到约 4ms，恢复慢一点是正常的，功能不能因此打折。两个常见误会要避开：`await Promise.resolve()` 只是排微任务，微任务会在浏览器处理输入和绘制之前被一口气跑完，等于没让；`requestAnimationFrame` 是等下一帧绘制前回调，页面隐藏时可能长期不触发，回调内同步重活仍会推迟该帧绘制，它不是通用的让出手段。分批请求（并发上限，见 `FE-JS-004`）与让出主线程（单任务切片）解决不同问题，不能根据其中一个推断另一个已解决。
3. **优先级别想当然。** 普通事件处理里调用 `scheduler.yield()`，续延任务是默认的 `user-visible` 优先级；只有当代码本身跑在 `scheduler.postTask()` 的任务里时，yield 才继承那个任务的优先级和中止信号。想让后台批处理给交互让路，要么把批处理放进低优先级的 `postTask`，要么老老实实靠切片预算控制占用，别指望 yield 自动变聪明。可延后、可丢弃的活（预热缓存、埋点补发）可以用 `requestIdleCallback`，但要先探测 `typeof globalThis.requestIdleCallback === 'function'`——Safari 不支持它，裸调用当场抛错，和 `scheduler.yield` 一样先探测、必回退（无此 API 时用 `setTimeout` 兜底）；还要带 `timeout`，忙碌页面上空闲期可能迟迟不来。
4. **先反馈，再干活；恢复时先验明正身。** 点击后先把按下态、加载指示这类可见反馈画出来，再 yield 一次去做重活——顺序反了，用户看到的就是「点了没反应」。每片恢复执行前先检查：这个任务还是当前意图吗？查询已经切换、组件已经卸载、用户已经取消，就直接停，不要把过期结果提交上去。让出期间抛出的错误要有出口，不能变成未处理拒绝。

## 原因与典型错误后果

最常见的假修复是把循环改成 `async` 再逐项 `await Promise.resolve()`，代码看起来异步了，主线程其实一口气跑完全部行才轮到输入，INP 纹丝不动。另一种是只在 Chrome 里测过就裸用 `scheduler.yield()`，上线后 Safari 用户点筛选直接报错，功能整个没了。还有一种更隐蔽：片切得极细、每行都让出，低端机上总时长翻倍，用户等得更久，还以为是数据变多了。

## 正例

```js
// 探测在前、回退在后：Safari 没有 scheduler.yield，走 setTimeout 一样能让出
function yieldToMain() {
  if (typeof globalThis.scheduler?.yield === 'function') {
    return globalThis.scheduler.yield();
  }
  return new Promise((resolve) => setTimeout(resolve, 0));
}

// 可延后、可丢弃的活才用空闲回调；Safari 没有 requestIdleCallback，同样先探测再回退，
// 且必须带 timeout，不能无限期等空闲。
function scheduleIdle(work) {
  if (typeof globalThis.requestIdleCallback === 'function') {
    return globalThis.requestIdleCallback(work, { timeout: 2000 });
  }
  return setTimeout(() => work({ didTimeout: true, timeRemaining: () => 0 }), 0);
}

// budgetMs 是试验起点，按目标设备实测调整；isCurrent 由调用方提供，
// 查询切换或组件卸载后返回 false，过期切片直接停、不提交。
// 调用方漏传 isCurrent 时按“始终当前”处理，不要让校验本身抛错。
async function filterRows(rows, match, { budgetMs = 8, isCurrent, show, onError }) {
  const current = typeof isCurrent === 'function' ? isCurrent : () => true;
  const result = [];
  try {
    // 首片之前先让出一次：调用方刚画的按下态/加载指示要等主线程让出才可能上屏，
    // 同步跑完首片再 yield，反馈就被首片堵在后面了。
    await yieldToMain();
    if (!current()) return;
    let sliceStart = performance.now();
    for (const row of rows) {
      if (!current()) return;
      if (match(row)) result.push(row);
      if (performance.now() - sliceStart >= budgetMs) {
        await yieldToMain();
        if (!current()) return;
        sliceStart = performance.now();
      }
    }
    if (current()) show(result);
  } catch (error) {
    // 过期任务的错误不再报 onError，避免旧查询的错误覆盖新界面；需要遥测时在此另行记录。
    if (current()) onError(error);
  }
}
```

调用方先画反馈再启动重活：先改按钮按下态或加载指示，然后调用 `filterRows`；它在首片之前先 yield 一次，就是给这次反馈绘制留机会（让出不保证绘制一定发生，但不让出则反馈一定被首片堵住）。不要等三万行筛完才第一次更新界面。

## 反例

```js
async function filterRows(rows, match, show) {
  const result = [];
  for (const row of rows) {
    await Promise.resolve(); // 微任务不让出主线程，输入照样排队
    if (match(row)) result.push(row);
  }
  show(result);
}

async function refresh(rows, match, show) {
  await scheduler.yield(); // 未探测：Safari 上 scheduler 不存在，直接抛错
  show(rows.filter(match));
}
```

## 例外与不适用条件

单次不可分割的同步调用切不开，比如解析一个超大 JSON、一次昂贵的同步布局读取——在它前后 yield 只是摆样子。这类活要么移入 Worker（数据能结构化克隆或转移时），要么改成分段解析、流式处理。总耗时本就远低于一帧的工作不必切片。纯计算且量大的活优先评估 Worker，见 FE-PERF-005；本条只管决定留在主线程上的那部分。

## 检查方式与覆盖边界

在目标设备（或 CPU 限速）下录制筛选交互的性能时间线：最长任务应被切开，片间能看到输入被处理，总时长不因切片明显变长。再把探测分支关掉模拟无 `scheduler.yield` 的浏览器，同一交互应走回退路径正常完成。切片途中切换查询，旧结果不得覆盖新界面。

本仓未在真实设备上测 INP，切片预算、回退路径的恢复延迟与 Safari 实际表现须在目标应用验收；`scheduler.yield` 的兼容口径以核验日 MDN 记载为准，合并前建议复核。
