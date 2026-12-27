---
id: FE-ANG-002
titleZh: 通过依赖注入与 DestroyRef 管理订阅与资源释放
titleEn: Manage subscription and resource teardown with Dependency Injection and DestroyRef
summaryEn: 'Bind subscriptions to the owning Angular scope with DestroyRef and takeUntilDestroyed. Guard repeated starts separately. Strict template checking is FE-ANG-006; the Angular 22 toolchain matrix is FE-ENG-001.'
level: 强制
chapter: '09'
domain: ANG
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - build
    - ssr
    - client-runtime
  languages:
    - typescript
  languageVersion: 'TypeScript 6.0 (strict, >=6.0.0 <6.1.0)'
  frameworks:
    - name: Angular
      version: '22.x'
  metaFrameworks: []
  scenarios:
    - Angular 组件、指令与非根服务中的 RxJS Observable 订阅与浏览器资源释放
    - Angular 22 工程的依赖注入上下文与订阅生命周期管理
sources:
  - key: angular-destroyref
    basis: 'Angular 22 官方 DestroyRef API 文档规定可通过 inject(DestroyRef) 与 destroyRef.onDestroy(...) 将 DOM 监听、Observer、定时器与 AbortController 等非 RxJS 资源绑定到宿主销毁周期自动清理。'
    boundary: '适用于 Angular 依赖注入管理的组件、指令与非根服务；应用级 providedIn: root 单例仅在应用销毁时触发 DestroyRef。'
  - key: angular-take-until-destroyed
    basis: 'Angular takeUntilDestroyed 在对应上下文销毁时完成数据流。可在注入上下文内省略参数，普通事件回调等注入上下文之外的调用需传入已有的 DestroyRef。'
    boundary: '仅适用于 RxJS Observable 订阅清理；模板 AsyncPipe 与 toSignal() 已内置销毁绑定。'
  - key: lx-engineering-policy
    basis: '凌霄版要求优先 inject() 声明依赖，并同时处理订阅泄漏与同一任务重复启动。是否允许多个独立任务并行由业务决定。inject() 优先为 LX 工程约定：来源登记尚无对应 Angular 官方条目（takeUntilDestroyed 来源仅支撑注入上下文区分），补登记前不得冒充官方要求。严格模板检查见 FE-ANG-006。'
    boundary: '适用于 Angular 依赖注入管理的组件、指令与服务；应用级单例的销毁时机见例外条件。'
verification:
  methods:
    - type
    - browser
    - manual
  coverage: partial
  coverageSummary: '根仓隔离样板 examples/angular/ 已锁定 Angular 22.3.3、TypeScript 6.0.3 与 angular-eslint 22.8.0，并在 scripts/verify-examples.mjs 中验证 DestroyRef/takeUntilDestroyed、构建与 Chromium 行为；静态工具仍无法自动发现所有遗漏的手动 .subscribe() 清理，须结合销毁单测与人工评审兜底。'
  checkers: []
  fixtures: []
  tests:
    - scripts/verify-examples.mjs
  manualReviewPoints:
    - '核对所有手动 .subscribe() 是否绑定 takeUntilDestroyed()（或在非注入上下文中显式传入 this.destroyRef），且无未释放的长生命周期订阅'
    - '核对 DOM 事件监听、ResizeObserver、setInterval 及第三方实例是否通过 inject(DestroyRef).onDestroy(...) 对称释放'
exceptions:
  allowed: true
  summary: '单次发出后立即 complete 的有限流（如 HttpClient 单次请求）虽不会永久泄漏内存，但在路由切换或表单重复触发导致过期回调风险时仍应取消订阅。'
  conditions:
    - '在模板中通过 AsyncPipe 消费或通过 toSignal() 桥接的 Observable 由 Angular 自动绑定销毁释放，无需重复叠加 takeUntilDestroyed()'
    - '应用级 providedIn: root 的全局单例服务在整个应用生命周期存活，若其内部维护贯穿应用始终的全局流，需在注释中注明单例生命周期而非误漏清理'
  approvalAndVerification: '非根作用域的长期订阅例外需经技术评审确认，并通过组件重复创建与销毁的内存/回调计数单元测试证明无残留监听器。'
relatedRules:
  - FE-PERF-003
  - FE-ANG-001
  - FE-TS-002
  - FE-ANG-006
  - FE-ENG-001
keywords:
  zh:
    - DestroyRef
    - takeUntilDestroyed
    - 依赖注入上下文
    - 订阅泄漏防护
    - 没退订
    - 订阅没取消
  en:
    - DestroyRef
    - takeUntilDestroyed
    - injection context
    - subscription teardown
---

## 正文规定

1. **绑定宿主销毁生命周期释放全部订阅与外部资源**：
   - 消费 RxJS `Observable` 时，优先在模板中使用 `AsyncPipe` 或在注入上下文中使用 `toSignal()`（由框架自动管理订阅与销毁）；
   - 确需手动调用 `.subscribe()` 时，**必须**通过 `@angular/core/rxjs-interop` 的 `takeUntilDestroyed()` 绑定组件/指令/服务销毁周期；
   - **严格区分注入上下文**：在字段初始化器或 `constructor` 等注入上下文内可直接调用无参 `takeUntilDestroyed()`；若在 `ngOnInit`、事件回调或异步回调等**非注入上下文**中订阅，**必须**预先在类字段中通过 `private readonly destroyRef = inject(DestroyRef)` 获取句柄，并显式传入 `takeUntilDestroyed(this.destroyRef)`；
   - 对于非 RxJS 资源（`ResizeObserver`、原生 `addEventListener`、`setInterval`、第三方实例），必须通过 `this.destroyRef.onDestroy(() => { ... })` 注册对称清理函数（协同遵守 `FE-PERF-003`）。
2. **优先使用 `inject()` 声明依赖**（LX 工程约定，见来源边界）：在组件、指令、守卫与服务中优先通过 `inject()` 函数在注入上下文中获取依赖，保持泛型类型完整推导并减少继承链构造器样板。
3. **按资源实际寿命选作用域**。页面离开就应停止的工作要绑定该组件的 `DestroyRef`。根服务自身的销毁时机通常晚于页面退出。对只允许一个实例的轮询，还要在启动入口检查已有订阅，按业务需要允许提前停止。

## 原因与典型错误后果

- **遗漏取消订阅导致内存泄漏与幽灵回调**：组件销毁后，如果对共享服务 `Subject`、`Router.events` 或 `interval()` 的订阅未解除，订阅闭包会持续持有组件实例与 DOM 引用无法被 GC 回收；用户每次进出页面都会叠加一份新订阅，触发重复接口请求或操作已销毁视图。
- **在非注入上下文误用无参 `takeUntilDestroyed()`**：在 `ngOnInit` 或按钮点击事件中直接写 `takeUntilDestroyed()` 会在运行期抛出 `NG0203`（`inject() must be called from an injection context`）错误导致功能中断。

## 正例

同一组件只持有一个轮询任务。操作按钮在启动与停止间复用，`takeUntilDestroyed` 负责离开组件时的清理，手动停止则立即取消当前订阅。

```ts
import { Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent, interval, type Subscription } from 'rxjs';
import { throttleTime } from 'rxjs/operators';

@Component({
  selector: 'app-metrics-ticker',
  template: `
    <section>
      <p>容器宽度：{{ containerWidth() }}px</p>
      <p>心跳计数：{{ ticks() }}</p>
      <button type="button" (click)="polling() ? stopPolling() : startPolling()">
        {{ polling() ? '停止轮询' : '开启轮询' }}
      </button>
    </section>
  `
})
export class MetricsTickerComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);

  public readonly containerWidth = signal(0);
  public readonly ticks = signal(0);
  protected readonly polling = signal<Subscription | null>(null);

  public constructor() {
    // 合规一：在注入上下文内直接调用无参 takeUntilDestroyed()
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(throttleTime(150), takeUntilDestroyed())
        .subscribe(() => {
          this.containerWidth.set(this.hostElement.nativeElement.clientWidth);
        });
    }

    // 合规二：非 RxJS 外部观察者通过 DestroyRef.onDestroy 精确释放
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          this.containerWidth.set(Math.round(entry.contentRect.width));
        }
      });
      observer.observe(this.hostElement.nativeElement);
      this.destroyRef.onDestroy(() => {
        observer.disconnect();
      });
    }
  }

  public startPolling(): void {
    if (this.polling() || this.destroyRef.destroyed) return;
    // 合规三：事件方法处于注入上下文之外，显式传入预先注入的 this.destroyRef
    const subscription = interval(5000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.ticks.update((count) => count + 1));
    this.polling.set(subscription);
  }

  public stopPolling(): void {
    this.polling()?.unsubscribe();
    this.polling.set(null);
  }
}
```

## 反例

每次点击都新建 `interval(5000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(...)`。这些订阅在销毁时都能结束，页面存活期间却会同时执行，连点三次就可能发出三份相同的请求。

```ts
import { Component, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-leaking-ticker',
  template: `<p>{{ ticks() }}</p>`
})
export class LeakingTickerComponent implements OnInit {
  public readonly ticks = signal(0);

  public ngOnInit(): void {
    // 违规一：未绑定任何取消逻辑，组件销毁后 interval 订阅永久泄漏并持续触发回调
    interval(1000).subscribe((count) => {
      this.ticks.set(count);
    });
  }

  public startBroken(): void {
    // 违规二：在非注入上下文（普通事件方法）调用无参 takeUntilDestroyed()，运行期抛出 NG0203
    interval(2000)
      .pipe(takeUntilDestroyed())
      .subscribe((count) => {
        this.ticks.set(count);
      });
  }
}
```

## 例外与不适用条件

- **自动管理订阅的声明式 API**：模板中的 `AsyncPipe` 与注入上下文内的 `toSignal()` 内部已绑定销毁清理，无需再手动嵌套 `takeUntilDestroyed()`。
- **有限一次性请求流**：`HttpClient` 单次请求会在响应返回后自动 `complete`，但若存在组件提前销毁后仍执行回调更新状态或产生副作用的风险，仍建议结合 `takeUntilDestroyed(this.destroyRef)` 或 `switchMap` 中止未完成请求。
- **严格模板与版本矩阵**：`strictTemplates` 基线见 `FE-ANG-006`，Angular 22.x 工具链兼容矩阵见 `FE-ENG-001`，本条不重复规定。

## 检查方式与覆盖边界

- 在正例的组件测试中连续调用两次 `startPolling()`，虚拟时钟推进 5 秒，计数应为 1。调用 `stopPolling()` 后再推进 5 秒，计数仍为 1。重新启动并推进 5 秒后应为 2，销毁组件后继续推进应保持 2。样板中已有的搜索去抖订阅无法代替这组轮询断言。
- **当前校验状态（`partial`）**：本仓库在隔离依赖子项目 `examples/angular/` 中实装了 Angular `22.3.3`、TypeScript `6.0.3` 与 `angular-eslint@22.8.0`，并通过 `scripts/verify-examples.mjs` 执行 `lint`、`typecheck`、`test`、`ng build` 及真实 Chromium 交互验证；根仓默认 `npm run lint` 不直接运行 `angular-eslint`。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应将 `ng build` / `ngc` 纳入 CI 阻断门禁，并结合组件销毁单元测试（调用 `fixture.destroy()` 后推进虚拟时钟确认无后续回调触发）；编译器无法自动拦截所有遗漏的手动 `.subscribe()` 清理，必须结合代码评审与销毁测试兜底。
