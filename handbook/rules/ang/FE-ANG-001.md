---
id: FE-ANG-001
titleZh: 使用 Angular Signals 与纯 computed() 表达派生状态并避免在 effect() 中级联写状态
titleEn: Express derived state with Angular Signals and pure computed(), avoiding cascading signal writes inside effect()
summaryEn: 'Model reactive state in Angular 22 with signal(), input(), and pure memoized computed() (or linkedSignal() when overridable), reserving effect() strictly for synchronizing with non-reactive external APIs rather than cascading signal writes.'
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
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
  languageVersion: 'TypeScript 6.0 (strict, >=6.0.0 <6.1.0)'
  frameworks:
    - name: Angular
      version: '22.x'
  metaFrameworks: []
  scenarios:
    - Angular 组件、指令与服务中的响应式状态与派生值建模
    - 将 Signals 状态同步到浏览器存储、Canvas、日志或第三方非响应式库
sources:
  - key: angular-signals-guide
    basis: 'Angular 22 官方 Signals 指南明确说明 computed() 是惰性求值且带记忆化的纯派生信号，effect() 应仅用于向非响应式外部 API 同步副作用，而不应用于同步本可派生的状态。'
    boundary: '本条适用于 Angular Signals 响应式模型，不替代 RxJS 在复杂异步事件流、重试/背压或防抖节流中的定位。'
  - key: angular-linked-choice
    basis: linkedSignal 的计算函数能取得源数据与前一次的选中值。
    boundary: 选择失效后按本例约定回到第一行，空列表不选中。
  - key: angular-effect-choice
    basis: 需要连接非响应式 API 时可用 effect，并通过 onCleanup 释放外部资源。
    boundary: 数据传播优先使用派生值，不以 effect 的执行时刻保证同步顺序。
  - key: lx-engineering-policy
    basis: '凌霄版禁止在 effect() 中无保护写入其他可写 signal 造成级联更新或循环重算，并要求服务对外以 asReadonly() 封装写边界。'
    boundary: '属于 Angular 工程架构强制治理约束，允许在明确需要“源变更重置且局部可覆写”时使用 linkedSignal() 替代手写 effect 同步。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '当前手册基线将本条登记为人工代码评审与行为验证；静态工具难以自动识别隐蔽跨服务调用链中在 effect() 内触发的间接状态写入，须通过代码评审与组件单元测试核查。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对所有可由现有 signal/input 推导的展示值是否使用纯 computed()，不存在额外定义冗余 writable signal 再由 effect() 同步写入的写法'
    - '核对每个 computed() 计算函数是否纯净无副作用，且未原地修改源数组或源对象'
    - '核对所有 effect() 是否仅面向非响应式外部系统（如 localStorage、DOM/Canvas、第三方 SDK），且内部持有外部句柄时是否使用 onCleanup 注册清理函数'
    - '核对共享服务中的可写 signal 是否通过 .asReadonly() 对外暴露只读视图，写操作收敛在不可变更新方法中'
exceptions:
  allowed: true
  summary: '当需要把状态单向同步到外部非响应式世界，或派生状态本身允许局部临时覆写时，应按场景选用带清理的 effect() 或 linkedSignal()，而非在 effect() 中无保护互写状态。'
  conditions:
    - '当某个派生值随源信号变化需要重置、同时又允许用户局部手工覆写（如列表变化重置选中页码或默认选项）时，应使用 Angular linkedSignal() 而非 effect() 写入'
    - '将信号状态单向桥接到外部非响应式库（如 Chart 实例、localStorage、DOM 焦点或遥测 SDK）时可使用 effect((onCleanup) => ...)，并确保不形成环路写回'
  approvalAndVerification: '涉及复杂 effect 外部桥接或 linkedSignal 的组件须编写单元测试验证依赖更新次数、无循环触发以及组件销毁时的清理执行。'
relatedRules:
  - FE-CMP-001
  - FE-ANG-002
keywords:
  zh:
    - Angular Signals
    - computed纯派生
    - effect副作用边界
    - 禁止级联写状态
    - linkedSignal
    - asReadonly
  en:
    - angular signals
    - computed signal
    - effect side effects
    - cascading signal writes
    - linkedSignal
    - asReadonly
---

## 正文规定

1. **以最小权威 `signal()` 搭配纯 `computed()` 建模状态**：
   - 组件与服务应仅将无法推导的源数据存为 `signal()`（或组件 `input()`），在 Signals 模型内需要共享或缓存的同步筛选结果、聚合计数和视图映射使用纯 `computed()` 声明。简单模板表达式可以直接读取，已有表单校验状态不必再镜像一份；
   - `computed()` 的计算函数必须保持纯净无副作用，禁止在其中发起异步请求、修改 DOM、调用 `.set()`/`.update()` 写入其他 signal 或原地修改源数组（如 `.sort()`）。
2. **禁止在 `effect()` 中无保护写入状态造成级联更新**：
   - 不得为了“把信号 A 的变化同步给信号 B”而编写 `effect(() => this.b.set(derive(this.a())))`；
   - 若某状态需要随源信号变化自动重置、同时又允许用户局部修改（例如切换分类后默认选中第一条，但用户可切换选中项），应使用 `linkedSignal()` 表达，而不是在 `effect()` 中手动 `.set()`；
   - 严禁多个 `effect()` 互相读写彼此监听的信号形成循环调度。
3. **将 `effect()` 严格限定于非响应式外部世界同步并注册清理**：
   - `effect()` 仅用于把 Signals 状态同步至无法感知 Signals 的外部 API（如 `localStorage`、原生 DOM/Canvas 绘图、第三方图表/编辑器实例、受控审计日志）；
   - 若 `effect()` 创建了定时器、监听器或外部资源，必须通过 `effect((onCleanup) => { ... onCleanup(() => { ... }); })` 注册对称清理函数。
4. **封装写权限与不可变更新**：服务内维护的 `WritableSignal` 应声明为 `private readonly`，通过 `.asReadonly()` 向组件暴露只读视图；更新对象/数组信号时通过 `.set()` 或 `.update()` 返回新引用，确保变更检测与相等性判定可预测。`.asReadonly()` 隐藏写入方法，但不深度冻结对象。对含数组的服务还要限制元素的修改入口。

## 原因与典型错误后果

Angular `computed()` 是**惰性求值且带依赖记忆化**的同步派生图节点：仅当被读取且上游依赖真正发生变化时才重新计算，读取点始终能看到一致的最新值。

反之，在 `effect()` 中写入其他可写 signal 会破坏单向派生拓扑，带来一系列隐蔽问题：

- **额外变更检测周期与中间撕裂态**：用 `effect()` 再次写入状态可能让两次读取跨越不同的更新阶段，额外触发计算，测试也容易依赖调度时机；
- **级联更新与无限循环**：信号 A 驱动 `effect` 改写信号 B，信号 B 又触发另一处 `effect` 回写信号 A，轻则性能雪崩，重则直接死循环阻塞主线程；
- **隐藏写路径难以追踪**：服务把可写 signal 直接公开给多个组件任意 `.set()`，会彻底破坏状态归属与可调试性。

## 正例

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

  // 合规：对外仅暴露只读视图，写入口收敛到语义方法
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
  // 只读视图来自 store，组件内不另维护公开可写 keyword；写入走 store.setKeyword()
  public readonly keyword = this.store.keyword;

  // 合规一：纯 computed() 惰性派生，不原地修改输入数组，无外部副作用
  public readonly filteredRules = computed<readonly RuleEntry[]>(() => {
    const query = this.keyword().trim().toLowerCase();
    return this.rules().filter((rule) => rule.title.toLowerCase().includes(query));
  });

  // 合规二：需要随 filteredRules 变化重置但允许局部覆写时，使用 linkedSignal 而非 effect 写状态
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
    // 在浏览器向外部监听方通知公开的匹配数量，销毁或输入变化时取消未发送的通知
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

## 反例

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

  // 违规一：维护可通过 computed 直接推导的冗余 writable signal
  public readonly filteredRules = signal<MutableRule[]>([]);
  public readonly auditReads = signal(0);

  // 违规二：读取 computed 时原地修改输入数组
  public readonly brokenSorted = computed(() => {
    const sorted = this.rules().sort((a, b) => a.title.localeCompare(b.title));
    return sorted;
  });

  public constructor() {
    // 违规三：在 effect 中无保护写入状态，制造冗余调度周期与级联更新风险
    effect(() => {
      const q = this.keyword().toLowerCase();
      this.filteredRules.set(this.rules().filter((item) => item.title.toLowerCase().includes(q)));
      this.auditReads.update((count) => count + 1);
    });
  }
}
```

## 例外与不适用条件

- **与 RxJS 异步流协作**：涉及复杂时间轴操作（如 `switchMap`、`debounceTime`、`retry`、多路合并流）时，应继续使用 RxJS 管道并通过 `toSignal()` 桥接为只读 Signal，不必强行用 Signals + `effect()` 模拟流操作符。
- **跨组件命令式外部库集成**：集成必须接收命令式 API 调用的外部图表、地图或富文本编辑器时，使用 `effect((onCleanup) => ...)` 同步状态并在 `onCleanup` 中释放句柄属于正当用法。

## 检查方式与覆盖边界

- **当前校验状态（`manual-only`）**：`examples/angular/` 已运行独立 Angular 编译和 `angular-eslint`，其中的纯筛选和实际界面不等于本条正例的自动覆盖。单独验证选择第二行后刷新，若该行仍在，应保留选择。再删除该行，应选择首行，清空列表后为 `null`。
- **下游工程补充手段与覆盖边界**：下游 Angular 22 工程应结合组件单元测试验证 `computed()` 纯度、`linkedSignal()` 重置行为与 `effect()` 调用次数，不得依赖旧版 `allowSignalWrites` 兼容选项（Angular 22 不应使用、可能已移除，未在线核验前不要按此选项写代码）；静态分析难以发现通过间接服务方法在 `effect()` 内部触发的跨模块信号写入，仍须依靠架构评审与单测兜底。
