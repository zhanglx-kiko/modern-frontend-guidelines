## Requirements

1. **Model state with minimal authoritative `signal()` plus pure `computed()`**:
   - Components and services should store only non-derivable source data as `signal()` (or component `input()`); synchronous filter results, aggregate counts, and view mappings that need sharing or caching within the Signals model are declared with pure `computed()`. Simple template expressions can be read directly, and existing form validation state need not be mirrored again;
   - The computation function of `computed()` must stay pure and side-effect-free; do not initiate asynchronous requests, modify the DOM, call `.set()`/`.update()` to write other signals, or mutate the source array in place (such as `.sort()`) inside it.
2. **Do not write state unguarded in `effect()`, causing cascading updates**:
   - Do not write `effect(() => this.b.set(derive(this.a())))` in order to "synchronize signal A's changes to signal B";
   - If a state needs to reset automatically as the source signal changes while also allowing local user modification (for example, defaulting to selecting the first item after switching category, while the user may switch the selected item), use `linkedSignal()` to express it rather than manually calling `.set()` in `effect()`;
   - Strictly do not let multiple `effect()`s read and write the signals the others listen to, forming cyclic scheduling.
3. **Strictly confine `effect()` to synchronization with the non-reactive external world and register cleanup**:
   - `effect()` is used only to synchronize Signals state to external APIs that cannot perceive Signals (such as `localStorage`, native DOM/Canvas drawing, third-party chart/editor instances, controlled audit logs);
   - If an `effect()` creates timers, listeners, or external resources, register a symmetric cleanup function via `effect((onCleanup) => { ... onCleanup(() => { ... }); })`.
4. **Encapsulate write permission and update immutably**: a `WritableSignal` maintained inside a service should be declared `private readonly`, exposing a read-only view to components via `.asReadonly()`; when updating object/array signals, return a new reference via `.set()` or `.update()`, ensuring change detection and equality judgment are predictable. `.asReadonly()` hides the write methods but does not deep-freeze the object. For services containing arrays, also restrict the entry points for modifying elements.

## Rationale and typical failure consequences

Angular `computed()` is a synchronous derived-graph node that is **lazily evaluated with dependency memoization**: it recomputes only when read and an upstream dependency has genuinely changed, and readers always see a consistent latest value.

Conversely, writing other writable signals in `effect()` breaks the unidirectional derivation topology and brings a series of hidden problems:

- **Extra change-detection cycles and intermediate torn states**: writing state again with `effect()` may let two reads span different update phases, trigger extra computation, and make tests depend on scheduling timing;
- **Cascading updates and infinite loops**: signal A drives an `effect` that rewrites signal B, and signal B triggers another `effect` that writes back to signal A — at best a performance avalanche, at worst a direct infinite loop blocking the main thread;
- **Hidden write paths that are hard to trace**: a service exposing a writable signal directly to multiple components for arbitrary `.set()` thoroughly destroys state ownership and debuggability.

## Positive example

```ts
import {
  Component,
  computed,
  effect,
  inject,
  Injectable,
  input,
  linkedSignal,
  signal
} from '@angular/core';

export interface RuleEntry {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

@Injectable({ providedIn: 'root' })
export class RuleFilterStore {
  private readonly _keyword = signal('');
  private readonly _level = signal<'all' | RuleEntry['level']>('all');

  // Compliant: externally expose only a read-only view; write entry points converge into semantic methods
  public readonly keyword = this._keyword.asReadonly();
  public readonly level = this._level.asReadonly();

  public setKeyword(next: string): void {
    this._keyword.set(next);
  }

  public setLevel(next: 'all' | RuleEntry['level']): void {
    this._level.set(next);
  }
}

@Component({
  selector: 'app-rule-board',
  standalone: true,
  template: `
    <p>匹配规则：{{ filteredRules().length }} 条，当前选中：{{ selectedRuleId() ?? '无' }}</p>
  `
})
export class RuleBoardComponent {
  private readonly store = inject(RuleFilterStore);
  public readonly rules = input.required<readonly RuleEntry[]>();
  // The read-only view comes from the store; the component does not maintain another public writable keyword; writes go through store.setKeyword()
  public readonly keyword = this.store.keyword;

  // Compliance 1: pure computed() lazy derivation, without mutating the input array in place and with no external side effects
  public readonly filteredRules = computed<readonly RuleEntry[]>(() => {
    const query = this.keyword().trim().toLowerCase();
    return this.rules().filter((rule) => rule.title.toLowerCase().includes(query));
  });

  // Compliance 2: when resetting as filteredRules changes but local override is allowed, use linkedSignal rather than effect writing state
  public readonly selectedRuleId = linkedSignal<readonly RuleEntry[], string | null>({
    source: this.filteredRules,
    computation: (list, previous) => {
      const prevId = previous?.value ?? null;
      if (prevId && list.some((item) => item.id === prevId)) {
        return prevId;
      }
      return list[0]?.id ?? null;
    }
  });

  public constructor() {
    // In the browser, notify external listeners of the public match count; cancel unsent notifications on destroy or input change
    effect((onCleanup) => {
      if (typeof window === 'undefined') return;
      const count = this.filteredRules().length;
      const timer = globalThis.setTimeout(() => {
        window.dispatchEvent(new CustomEvent('rule-count', { detail: count }));
      }, 200);
      onCleanup(() => {
        globalThis.clearTimeout(timer);
      });
    });
  }
}
```

## Negative example

```ts
import { Component, computed, effect, input, signal } from '@angular/core';

interface MutableRule {
  id: string;
  title: string;
}

@Component({
  selector: 'app-unsafe-rule-board',
  standalone: true,
  template: `<p>{{ filteredRules().length }} / {{ brokenSorted().length }}</p>`
})
export class UnsafeRuleBoardComponent {
  public readonly rules = input.required<MutableRule[]>();
  public readonly keyword = signal('');

  // Violation 1: maintaining a redundant writable signal directly derivable via computed
  public readonly filteredRules = signal<MutableRule[]>([]);
  public readonly auditReads = signal(0);

  // Violation 2: mutating the input array in place when reading computed
  public readonly brokenSorted = computed(() => {
    const sorted = this.rules().sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  });

  public constructor() {
    // Violation 3: writing state unguarded in effect, creating redundant scheduling cycles and cascading-update risk
    effect(() => {
      const q = this.keyword().toLowerCase();
      this.filteredRules.set(this.rules().filter((item) => item.title.toLowerCase().includes(q)));
      this.auditReads.update((count) => count + 1);
    });
  }
}
```

## Exceptions and non-applicability

- **Collaboration with RxJS asynchronous streams**: for complex timeline operations (such as `switchMap`, `debounceTime`, `retry`, multi-way merged streams), continue using RxJS pipelines and bridge to a read-only Signal via `toSignal()`; there is no need to force Signals + `effect()` to simulate stream operators.
- **Cross-component imperative external-library integration**: when integrating external charts, maps, or rich-text editors that must receive imperative API calls, using `effect((onCleanup) => ...)` to synchronize state and releasing handles in `onCleanup` is legitimate usage.

## Verification and coverage boundaries

- **Current verification status (`manual-only`)**: `examples/angular/` has run independent Angular compilation and `angular-eslint`; its pure filtering and actual interface do not equal automated coverage of this rule's positive example. Separately verify selecting the second row and then refreshing: if that row still exists, the selection should be retained. Then delete that row — the first row should be selected — and after clearing the list it should be `null`.
- **Downstream project supplementary measures and coverage boundaries**: downstream Angular 22 projects should combine component unit tests to verify `computed()` purity, `linkedSignal()` reset behavior, and `effect()` call counts, and must not rely on the old `allowSignalWrites` compatibility option (Angular 22 should not use it and it may have been removed; do not write code against this option before online verification); static analysis has difficulty discovering cross-module signal writes triggered inside `effect()` through indirect service methods, so architecture review and unit tests must still back this up.
