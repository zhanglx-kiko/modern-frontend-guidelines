---
id: FE-ANG-005
titleZh: Angular 查询流切换到最新请求，单次失败后仍可继续
titleEn: Switch Angular reads to the latest request and recover inside the inner stream
summaryEn: Send empty input through switchMap to cancel pending reads. Handle per-request failures inside it and bind teardown to the complete subscription.
level: 推荐
chapter: '09'
domain: ANG
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
  languages:
    - typescript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Angular
      version: 22.x
  metaFrameworks: []
  scenarios:
    - 只显示最新匹配结果的库存搜索和可清空联想查询
sources:
  - key: angular-http-observable
    basis: HttpClient 的请求 Observable 在订阅时发出，解除订阅可中止在途操作。类型参数不验证响应。
    boundary: 取消客户端等待不能证明服务端写操作未执行。本条截止时间统一用 RxJS timeout() 操作符实现，不依赖 HttpClient 的 timeout 选项。
  - key: rx-switch-map
    basis: switchMap 收到新值后取消上一个内部订阅，只转发最新内部流。
    boundary: 仅适用于旧结果可丢弃的查询。
  - key: rx-catch-error
    basis: catchError 返回用于替换出错源的流，放置层级决定哪个流会结束。
    boundary: 在单次请求内部恢复属于本场景的设计选择。
  - key: angular-take-until-destroyed
    basis: takeUntilDestroyed 将订阅绑定到指定销毁作用域。
    boundary: 必须选用实际拥有搜索视图的 DestroyRef。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 现有样板只验证本地去抖查询。此处切换和恢复需带可控 HTTP 响应的组件测试。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 输入清空能否立刻解除旧订阅？一次 HTTP 失败后同一输入框还能继续查吗？
exceptions:
  allowed: true
  summary: 互相独立的任务不能互相取消。
  conditions:
    - 多张单据各自保存，或需要按顺序提交每一个事件。
  approvalAndVerification: 按任务 ID 验收终态，记录每个写入的去重和恢复责任。
relatedRules:
  - FE-ANG-002
  - FE-API-001
  - FE-ASYNC-001
keywords:
  zh:
    - Angular搜索失效
    - 清空后回显
    - 切换请求
    - 错误后重试
  en:
    - switchMap
    - catchError
    - RxJS cancellation
    - HttpClient
    - search after error
---

## 正文规定

当只需要最新读取时，将每次输入都交给 `switchMap`，包括清空。若产品要求输入一变就撤销旧查询，可在新内部流中延迟发起请求。在该流中处理本次失败，将等待、空、失败和已加载状态作为数据传递。把销毁绑定放在切换操作之后，以便连同在途的内部订阅一起解除。

同一个冷请求流有多个订阅者时可能多次发出请求。组件可以只订阅一次，把结果保存在信号里供模板复用。

## 原因与典型错误后果

在切换前过滤空串，清空就无法取消旧请求。把 `catchError` 放到最外层并返回一次性结果，首次失败后整个输入订阅便结束。屏幕仍能输入，网络面板却没有新查询。

## 正例

字段放在组件注入上下文中（片段：imports 省略，`HttpClient`/`inject`/`signal`/`Subject` 与 RxJS 操作符按项目实际导入）。`parseRows` 对 `unknown` 做运行时校验，失败时抛错。`SearchState` 区分空闲、加载、失败和已加载，已加载的空数组表示没有匹配。`startWith(loading)` 使加载态在去抖等待期间即显示，这是本例的有意行为；若产品要求去抖后再显示加载，须把 `startWith` 移到延迟之后并同步检查方式。

```ts
type SearchState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; rows: readonly unknown[] };
declare function parseRows(raw: unknown): readonly unknown[];

private readonly http = inject(HttpClient);
private readonly terms = new Subject<string>();
private readonly writableState = signal<SearchState>({ kind: 'idle' });
readonly state = this.writableState.asReadonly(); // 对外只读，写权限不外泄（协同 FE-ANG-001）

constructor() {
  this.terms.pipe(
    switchMap((text): Observable<SearchState> => {
      const q = text.trim();
      if (!q) return of({ kind: 'idle' } as const);
      return timer(200).pipe(
        switchMap(() =>
          this.http.get<unknown>('/api/stock', { params: { q } }).pipe(timeout(8000))
        ),
        map((raw) => ({ kind: 'ready', rows: parseRows(raw) } as const)),
        catchError(() => of({ kind: 'error' } as const)),
        startWith({ kind: 'loading' } as const)
      );
    }),
    takeUntilDestroyed()
  ).subscribe((next) => this.writableState.set(next));
}

search(text: string): void {
  this.terms.next(text);
}
```

## 反例

```ts
this.terms
  .pipe(
    filter((q) => q.trim().length > 0),
    switchMap((q) => this.http.get('/api/stock', { params: { q } })),
    catchError(() => of([])),
    takeUntilDestroyed()
  )
  .subscribe((rows) => this.show(rows));
```

## 例外与不适用条件

如果产品希望用户输入时仍显示最近一次已确认的结果，应标清其对应条件。并行上传、支付和保存不可仅用切换订阅裁定操作是否完成。示例中的两个时长都要按实际服务预算确定。

## 检查方式与覆盖边界

用虚拟时钟触发 A 请求，清空后立即核对 A 已取消且界面空闲。触发 B 并返回 500，输入相同 B 重试后返回空数组，应能看见新请求和无匹配状态。最后在 C 读取中销毁，确认 C 被取消。只验证组件销毁后没有报错无法证明取消生效。
