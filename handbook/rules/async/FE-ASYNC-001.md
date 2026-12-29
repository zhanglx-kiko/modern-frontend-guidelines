---
id: FE-ASYNC-001
titleZh: 过期异步结果不得覆盖当前有效状态
titleEn: Prevent stale asynchronous responses from overwriting active view state
summaryEn: In views that display the latest selection or query, guard state transitions with monotonic request tokens (in addition to optional AbortController cancellation) so stale resolutions, failures, or completion events never corrupt active state.
level: 强制
chapter: '12'
domain: ASYNC
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - client-runtime
    - test
  languages:
    - typescript
    - javascript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 单视图展示最近一次有效选择或查询结果的异步加载
    - 详情面板快速切换、搜索联想与筛选刷新
sources:
  - key: vue-watchers-cleanup
    basis: 'Vue 官方文档在 Watchers 清理章节中以 AbortController 演示在参数变更时清理旧请求，佐证参数驱动视图存在过期请求竞态问题。'
    boundary: '框架清理钩子与 AbortController 主要用于释放网络资源，属于可选优化手段；即使底层无法取消或取消过晚，状态层仍须通过不可复用的请求代次判定过期结果，不能仅依赖框架特定 API。'
  - key: lx-engineering-policy
    basis: '凌霄版将单视图最新结果场景下的过期成功、过期失败、过期加载态关闭、清空回填及 A-B-A 重复切换保护列为强制正确性边界。'
    boundary: '仅限定于“当前视图只应展示最近一次有效选择或查询”的场景；严禁把“最后一次请求优先”推广到所有并发请求（如独立后台上传、多条并行提交任务等）。'
verification:
  methods:
    - unit
    - browser
    - manual
  coverage: partial
  coverageSummary: 'Vitest 可控 Promise 测试覆盖全部 6 类乱序/清空/A-B-A 场景（含无法取消与迟到响应）；Playwright 在真实 Chromium 中拦截网络验证用户可见结果；其他业务页面的并发语义仍需按场景人工确认。'
  checkers: []
  fixtures: []
  tests:
    - tests/unit/async-controller.test.ts
    - tests/e2e/rule-explorer.async.spec.ts
  manualReviewPoints:
    - 确认状态更新前同时核对请求序号或等效的独立代次令牌，而非仅比较实体 ID（防止 A -> B -> A 连续切换时早期 A 冒充新 A）
    - 确认 catch 与 finally 分支同样受当前请求代次守卫，避免旧请求失败覆盖新成功结果或错误关闭新请求的加载态
    - 确认用户清空选择、关闭面板或切换路由时使旧令牌失效并取消在途请求，阻断迟到响应回填
exceptions:
  allowed: true
  summary: '本条不适用于本身要求保留全部独立结果、按服务端版本合并或排队顺序执行的并发业务场景。'
  conditions:
    - '多文件并行上传、批量导出任务等彼此独立的并发操作，各任务应按自身 taskId 独立维护状态，而非让后发任务丢弃先发任务'
    - '依赖服务端乐观锁或冲突合并的多端协同编辑请求，应按业务合并协议处理，而非简单采用最后请求覆盖'
  approvalAndVerification: '对非“最新选择单视图”的并发场景，须在设计说明中明确并发语义（排队、并行独立状态或乐观锁合并），并编写对应时序测试。'
relatedRules:
  - FE-API-001
  - FE-UX-001
  - FE-TEST-001
  - FE-API-002
  - FE-VUE-002
keywords:
  zh:
    - 竞态条件
    - 过期请求
    - 乱序响应
    - AbortController
    - 请求代次
    - 加载态保护
    - 旧结果覆盖
    - 旧数据覆盖新数据
    - 搜索结果串了
    - 迟到响应
    - 旧结果覆盖新结果
    - 快速打字
    - 请求晚了
    - 先发后到
    - 结果被顶掉
    - 旧请求覆盖
  en:
    - race condition
    - stale response
    - out-of-order async
    - abort controller
    - request sequence
    - loading state
---

## 正文规定

在“当前视图只应展示最近一次有效选择或查询结果”的前端异步场景中，状态控制逻辑**必须保证过期请求不能污染当前有效状态**：

1. **过期成功不得覆盖新结果**：请求 A 先发、请求 B 后发，若 B 先成功并展示，A 随后返回时必须丢弃 A 的数据，页面保持展示 B。
2. **过期失败不得覆盖新成功**：请求 B 已成功展示后，旧请求 A 随后失败（网络错误或 HTTP 错误）时，不得清除 B 的内容或弹出 A 的错误态。
3. **过期收尾不得关闭新加载态**：请求 B 仍在加载中，旧请求 A 先结束（无论成功、失败还是中止）时，不得将当前加载指示器置为完成。
4. **清空或取消后不得回填**：用户在请求 A 在途期间清空选择、重置筛选或关闭详情视图后，A 随后返回不得重新填充已清空的区域。
5. **重复选择同项不得混淆代次（A -> B -> A）**：用户先选 A、切到 B、再切回 A 时，早期 A 的迟到响应不得冒充第二次 A 请求的结果；必须使用单调递增的请求序号或等效的独立代次令牌识别，而不能仅凭“返回的 ID 等于当前选中 ID”放行。
6. **区分取消优化与过期保护**：可以使用 `AbortController` 及时取消旧请求以节省带宽，但**不得仅依赖取消动作**——必须同时在状态提交点校验当前有效请求令牌，覆盖底层无法取消或取消过晚的情况。

`FE-VUE-002` 中每次侦听回调各自创建的 `active` 也可充当代次令牌。条件是新一轮开始前与作用域退出时使上一轮永久失效，且成功、失败、收尾均验证本轮令牌。多轮共享一个可重新置真的标志会让早期请求再次生效。单独调用取消 API 同样不足以证明代次正确。

**把一次查询的所有可见结果放在同一代。** 筛选、排序、页码或身份任一变化都可能使旧结果失效。响应头到达后，解析正文和补充查询仍可能耗时。在最后一次等待之后、写入列表、总数、错误、忙碌状态或播报之前重新校验代次。

## 原因与典型错误后果

网络延迟具有天然不确定性，先发出的请求完全可能晚于后发出的请求返回。只靠“收到响应就 `setState`”或在 `finally` 中无条件写 `loading = false` 的代码，在真实弱网、代理重试或用户快速点击下会出现：

- 界面标题或选中项已是规则 B，但详情正文却在半秒后被旧请求 A 覆盖，造成严重数据错配；
- B 已成功渲染，迟到的 A 报错把整个详情区替换成错误页；
- B 仍在请求中，A 先结束把加载态提前关掉，页面呈现空白或闪烁；
- 用户清空详情后，旧响应突然重新把旧详情塞回页面。

## 正例

下面的守卫只管理请求代次和界面状态。传入的 `fetcher` 若读取普通 JSON，须按 `FE-API-001` 在请求层设置覆盖等头和读体的截止时间（总截止做法另见 FE-API-002），并转发守卫传入的取消信号。即便目标不变也应能超时退出，再次调用 `load` 可重试。加载期间保留的旧 `data` 须配合 `loading` 呈现遮蔽/标注，或以 `dataToken` 标明其代次，界面不得把旧结果当当前结果展示。

```ts
export class LatestDetailGuard<T> {
  private activeToken = 0;
  private controller: AbortController | null = null;
  public loading = false;
  public data: T | null = null;
  public dataToken = 0; // data 所属代次（data 为 null 时无意义），界面据此判断旧数据是否仍属当前查询
  public error: string | null = null;

  public async load(fetcher: (signal: AbortSignal) => Promise<T>): Promise<void> {
    this.controller?.abort();
    const controller = new AbortController();
    this.controller = controller;

    // 单调递增令牌：即使 A -> B -> A 再次选择同一 ID，也能区分新旧请求
    const token = ++this.activeToken;
    this.loading = true;
    this.error = null;

    try {
      const nextData = await fetcher(controller.signal);
      if (token !== this.activeToken) return;
      this.data = nextData;
      this.dataToken = token;
      this.error = null;
    } catch (err) {
      if (token !== this.activeToken) return;
      this.error = err instanceof Error ? err.message : '加载失败';
    } finally {
      // 仅当本请求仍是最新有效请求时才结束加载态
      if (token === this.activeToken) {
        this.loading = false;
        this.controller = null;
      }
    }
  }

  public clear(): void {
    this.activeToken += 1;
    this.controller?.abort();
    this.controller = null;
    this.loading = false;
    this.data = null;
    this.dataToken = this.activeToken;
    this.error = null;
  }
}
```

## 反例

```ts
export class UnsafeDetailLoader<T> {
  public selectedId: string | null = null;
  public loading = false;
  public data: T | null = null;
  public error: string | null = null;

  public async load(id: string, fetcher: () => Promise<T>): Promise<void> {
    this.selectedId = id;
    this.loading = true;
    try {
      const nextData = await fetcher();
      // 违规一：未校验请求代次，旧 A 晚到会覆盖 B；即便仅判断 id === selectedId 也无法防御 A->B->A
      this.data = nextData;
      this.error = null;
    } catch {
      // 违规二：旧请求失败会覆盖当前新成功视图
      this.error = '加载失败';
    } finally {
      // 违规三：旧请求先结束会提前关闭当前仍在进行的加载状态
      this.loading = false;
    }
  }
}
```

## 例外与不适用条件

- **严禁将“最后一次请求优先”规定为所有异步请求的通用模式**。对于多文件并发上传、队列式批量提交、彼此独立的卡片局部刷新或需要严格顺序落盘的写操作，应采用独立任务标识、串行队列或乐观锁版本控制，而非丢弃前序请求结果。

## 检查方式与覆盖边界

先查 A，再查 B，最后再查 A。让最早的 A 在最后一次 A 解析期间失败，再交换成迟到成功。新 A 的加载指示须保持到它自己结束，列表和总数只能来自新 A。

- **确定性单元测试（`unit`）**：`tests/unit/async-controller.test.ts` 直接测试生产控制器 `examples/rule-explorer/src/controller.ts`，使用可控 Promise 构造无法取消/取消过晚条件下与正文 1–6 逐项对应的场景（1 过期成功不覆盖、2 过期失败不覆盖新成功、3 过期收尾不关新加载态、4 清空后不回填、5 A-B-A 代次区分、6 仅取消不守卫仍须拦截）。
- **真实浏览器测试（`browser`）**：`tests/e2e/rule-explorer.async.spec.ts` 通过 Playwright 网络拦截显式控制请求到达与放行顺序，在真实 Chromium 中验证最终展示内容、加载态与清空态。
- **人工评审边界（`manual`）**：静态工具无法自动识别某次异步请求是否属于单视图最新结果语义，需在评审时核对并发业务语义与所有状态写回点。
