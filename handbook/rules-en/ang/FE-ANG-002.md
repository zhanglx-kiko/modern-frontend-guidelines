## Requirements

1. **Bind the host destroy lifecycle to release all subscriptions and external resources**:
   - When consuming an RxJS `Observable`, prefer `AsyncPipe` in templates or `toSignal()` in an injection context (the framework automatically manages subscription and destruction);
   - When manually calling `.subscribe()` is genuinely necessary, it **must** be bound to the component/directive/service destroy cycle via `takeUntilDestroyed()` from `@angular/core/rxjs-interop`;
   - **Strictly distinguish injection contexts**: in an injection context such as a field initializer or `constructor`, the no-argument `takeUntilDestroyed()` may be called directly; when subscribing in a **non-injection context** such as `ngOnInit`, an event callback, or an asynchronous callback, the handle **must** be obtained in advance in a class field via `private readonly destroyRef = inject(DestroyRef)` and explicitly passed as `takeUntilDestroyed(this.destroyRef)`;
   - For non-RxJS resources (`ResizeObserver`, native `addEventListener`, `setInterval`, third-party instances), register a symmetric cleanup function via `this.destroyRef.onDestroy(() => { ... })` (observe `FE-PERF-003` in coordination).
2. **Prefer declaring dependencies with `inject()`** (LX engineering convention; see source boundaries): in components, directives, guards, and services, prefer obtaining dependencies via the `inject()` function in an injection context, keeping complete generic type inference and reducing inheritance-chain constructor boilerplate.
3. **Choose scope by the resource's actual lifetime**. Work that should stop when leaving the page binds to that component's `DestroyRef`. A root service's own destruction timing is usually later than page exit. For polling that allows only one instance, also check for an existing subscription at the start entry point and allow stopping early when needed.

## Rationale and typical failure consequences

- **Missed unsubscription causing memory leaks and ghost callbacks**: after a component is destroyed, if subscriptions to a shared service `Subject`, `Router.events`, or `interval()` are not released, the subscription closures keep holding the component instance and DOM references, preventing GC reclamation; every time the user enters and leaves the page, another subscription stacks up, triggering duplicate API requests or operating on a destroyed view.
- **Misusing no-argument `takeUntilDestroyed()` in a non-injection context**: writing `takeUntilDestroyed()` directly in `ngOnInit` or a button-click event throws `NG0203` (`inject() must be called from an injection context`) at runtime, interrupting the feature.

## Positive example

The same component holds only one polling task. The operation button is reused between start and stop, `takeUntilDestroyed` handles cleanup when leaving the component, and manual stopping immediately cancels the current subscription.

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
    // Compliant 1: call takeUntilDestroyed() with no argument, directly in an injection context
    if (typeof window !== 'undefined') {
      fromEvent(window, 'resize')
        .pipe(throttleTime(150), takeUntilDestroyed())
        .subscribe(() => {
          this.containerWidth.set(this.hostElement.nativeElement.clientWidth);
        });
    }

    // Compliant 2: release non-RxJS observers explicitly via DestroyRef.onDestroy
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
    // Compliant 3: this event handler runs outside an injection context, so pass the pre-injected this.destroyRef explicitly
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

The template shows 容器宽度 (container width in pixels) and 心跳计数 (heartbeat count). The button switches between 停止轮询 (stop polling) and 开启轮询 (start polling).

## Negative example

Every click creates a new `interval(5000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(...)`. These subscriptions can all end on destruction, yet run simultaneously while the page is alive; three rapid clicks may send three identical requests.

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
    // Violation 1: nothing cancels it — after the component is destroyed the interval subscription leaks for good and keeps firing
    interval(1000).subscribe((count) => {
      this.ticks.set(count);
    });
  }

  public startBroken(): void {
    // Violation 2: no-argument takeUntilDestroyed() outside an injection context (a plain event handler) throws NG0203 at runtime
    interval(2000)
      .pipe(takeUntilDestroyed())
      .subscribe((count) => {
        this.ticks.set(count);
      });
  }
}
```

## Exceptions and non-applicability

- **Declarative APIs with automatically managed subscriptions**: `AsyncPipe` in templates and `toSignal()` in an injection context already bind destroy cleanup internally, so there is no need to manually nest `takeUntilDestroyed()` again.
- **Finite one-shot request streams**: an `HttpClient` single request automatically `complete`s after the response returns, but if there is a risk of callbacks still updating state or producing side effects after early component destruction, combining with `takeUntilDestroyed(this.destroyRef)` or `switchMap` to abort unfinished requests is still recommended.
- **Strict templates and the version matrix**: the `strictTemplates` baseline is covered by `FE-ANG-006` and the Angular 22.x toolchain compatibility matrix by `FE-ENG-001`; this rule does not repeat them.

## Verification and coverage boundaries

- In the positive example's component test, call `startPolling()` twice in succession and advance the virtual clock 5 seconds; the count should be 1. After calling `stopPolling()` and advancing another 5 seconds, the count remains 1. Restart and advance 5 seconds: it should be 2; after destroying the component and continuing to advance, it should stay 2. The existing search-debounce subscription in the example app is no substitute for this set of polling assertions.
- **Current verification status (`partial`)**: this repository implements Angular `22.3.3`, TypeScript `6.0.3`, and `angular-eslint@22.8.0` in the isolated-dependency sub-project `examples/angular/`, and executes `lint`, `typecheck`, `test`, `ng build`, and real Chromium interaction verification via `scripts/verify-examples.mjs`; the root repository's default `npm run lint` does not directly run `angular-eslint`.
- **Additional downstream measures and coverage boundaries**: downstream Angular 22 projects should include `ng build` / `ngc` (with `strictTemplates: true`) in CI blocking gates, combined with component-destruction unit tests (after calling `fixture.destroy()`, advance the virtual clock and confirm no subsequent callbacks fire); the compiler cannot automatically intercept all omitted manual `.subscribe()` cleanup, so code review and destruction tests must provide the backstop.
