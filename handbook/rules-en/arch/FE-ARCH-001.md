## Requirements

1. **Draw layer and domain boundaries by responsibility, keeping dependencies one-way**:
   - A front-end project should clearly distinguish the **application assembly layer** (route entry points, layout orchestration), **business domain modules** (state, API contracts, and views organized with high cohesion around business capabilities), and the **shared foundation layer** (design variables, base UI components, shared contracts, and pure utility functions);
   - Dependency direction stays strictly one-way (assembly layer -> domain layer -> shared foundation layer); the shared foundation layer must not depend back on specific business domains, and peer business domains should not form a mesh of mutual references.
2. **Expose stable contracts through narrowed public export entry points**:
   - Each business domain module or internal shared package should provide a clear public entry point (such as a controlled `index.ts` or the `exports` mapping in `package.json`), explicitly named-exporting only the components, functions, and types promised stable externally;
   - Module-internal implementation files (such as `internal/`, state details, private formatting helpers) are non-public contracts, which authors may freely refactor without breaking external callers.
3. **No deep internal-path coupling across modules**:
   - When an external module consumes a target capability, it must import only from the target module's public export entry point. **Never penetrate into the other side's internal directories through deep relative paths** (for example `../../../orders/internal/price-cache.js`).
4. **No circular dependencies, and control barrel-file side effects**:
   - Strictly no runtime `A -> B -> A` circular imports between modules; pure type cycles (both directions `import type`, with no runtime edge after compilation) may be exempted, but must be marked in review and must not mix in value imports — a value import in either direction is treated as a runtime cycle. When multiple domain modules need to share interface types or validation logic, move the shared contract down into a foundation contract module both depend on;
   - Public export entry points prefer explicit named exports (`export { ... }` / `export type { ... }`); avoid stuffing modules with top-level side effects or whole heavy dependency sets indiscriminately via `export *` into a giant single barrel file. Whether `export *` breaks tree-shaking depends on module side-effect declarations and bundler handling and must not be asserted across the board — judge by artifact analysis — while the risks of slowing hot updates and exposing internal APIs always exist.

## Rationale and typical failure consequences

- **Deep internal-path coupling**: once several business pages directly reference a module's internal private files not promised stable, any later directory adjustment, internal state refactor, or file rename becomes a breaking change affecting the whole repository;
- **Circular-dependency hazards**: under ESM live bindings and bundler module evaluation order, circular references easily trigger runtime `ReferenceError: Cannot access '...' before initialization`, inconsistency between test loading behavior and production artifacts, and hard-to-troubleshoot module initialization races;
- **Giant unbounded exports**: casual `export *` exposes internal draft functions as de facto public APIs and bundles whole unrelated subtrees into the initial bundle when a single utility function is imported.

## Positive example

```ts
// 1. Shared contract at the bottom layer: src/shared/contracts/money.ts (depends on no business code above it),
//    re-exported explicitly through the shared contracts' public entry src/shared/contracts/index.ts; consumers do not import money.ts directly
export interface MoneyAmount {
  readonly currency: 'CNY' | 'USD';
  readonly minorUnits: number;
}
// src/shared/contracts/index.ts: export type { MoneyAmount } from './money.js';

// 2. Orders domain public entry: src/modules/orders/index.ts (explicit named exports of the stable contract; internal/ stays hidden)
export { calculateOrderSummary } from './internal/summary.js';
export type { OrderDraft, OrderSummary } from './internal/types.js';

// 3. Checkout domain consumer: src/modules/checkout/checkout-service.ts (one-way dependency only via the public entry and shared contracts)
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';
import type { MoneyAmount } from '../../shared/contracts/index.js';

export function buildPayableAmount(draft: OrderDraft): MoneyAmount {
  const summary = calculateOrderSummary(draft);
  return summary.total;
}
```

## Negative example

```ts
// The negative-example file is src/modules/checkout/checkout-service.ts
// Violation 1: the checkout module reaches into the orders module's private internal files, coupling directly to a cache implementation with no stability commitment
import { __rawOrderCache } from '../orders/internal/order-cache.js';
// Violation 2: checkout also depends back on the public orders entry; orders/internal/summary.ts separately has
//   import { buildPayableAmount } from '../../checkout/checkout-service.js';
// which, together with this file's imports, makes the dependency bidirectional: orders <-> checkout (only this file's side is shown)
import { calculateOrderSummary, type OrderDraft } from '../orders/index.js';

export function inspectOrderTotal(orderId: string): string {
  const cachedDraft: OrderDraft | undefined = __rawOrderCache.get(orderId);
  if (!cachedDraft) return '订单不可用';
  return String(calculateOrderSummary(cachedDraft).total);
}
```

The negative example above binds external callers to the internal implementation detail `__rawOrderCache` and simultaneously creates an `orders <-> checkout` bidirectional circular reference; refactoring either side breaks the other side or scrambles initialization order.

## Exceptions and non-applicability

- Very small single-page tools or teaching demo projects (very few files, no multi-domain division) need not force-split multiple directory layers for formal layering's sake, but should still avoid circular dependencies and implicit global coupling.
- During governance of a legacy large front-end system, temporary compatibility re-export shims marked `@deprecated` may be used to eliminate deep imports in stages, with a clear cleanup deadline.
- Same-module unit tests may import the module's internal pure functions as needed for white-box boundary testing, but business code should not reuse that internal path.

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: this handbook's main repository currently includes no architecture-boundary plugin; module responsibility division and dependency direction need manual checking in code review and architecture design review.
- Large front-end business projects may additionally configure `package.json#exports` to encapsulate internal paths as needed, or introduce dependency-boundary static-check tools in the project (such as ESLint import boundary rules or dependency-graph detection scripts) as an automated backstop.
