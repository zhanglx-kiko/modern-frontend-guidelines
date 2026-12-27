## Requirements

1. **Maintain a single authoritative source of state (Single Source of Truth)**: a component or state module must store only **minimal, mutually orthogonal canonical source state** (for example the original list `items`, the search term `query`, the filter level `level`, and the currently selected identifier `selectedId`).
2. **Any data that can be computed from existing state or external input must be derived at read time; do not maintain a redundant copy as state** (Vue/Angular `computed` is lazy: it recalculates when read, not immediately):
   - The filtered list (`filteredItems`), the number of matches (`matchedCount`), the total amount (`totalPrice`), whether all items are selected (`isAllSelected`), whether the form can be submitted (`canSubmit`), and the current item object corresponding to `selectedId` (`selectedItem`) must all be derived from the source state;
   - **Never** store the same business object in two independent mutable states at once — the list array and `selectedItem` — and **never** use `useEffect`, `watch`, `effect()`, or `$effect` to listen for source-state changes and then manually call `setState` to synchronize a derived copy.
3. **How this maps across frameworks**:
   - **React 19**: compute directly in the component render body (use `useMemo` for pure memoization only when measurement shows a high computational cost; note that `useMemo` is only a performance hint — React may discard its cache and recompute, so the derivation itself must be cheap enough to redo and its result must not depend on a cache hit; build a real cache layer when a guaranteed cache is needed); see the framework-specific rule `FE-REACT-003`;
   - **Vue 3.5+**: use a pure, side-effect-free `computed()`; see the framework-specific rule `FE-VUE-001`;
   - **Angular 22**: use a lazily memoized `computed()` Signal; see the framework-specific rule `FE-ANG-001`;
   - **Svelte 5**: use purely declarative `$derived` / `$derived.by`; see the framework-specific rule `FE-SVELTE-001`; the form in which `$derived` can be temporarily overridden is not a path recommended by this rule, because overriding reintroduces the copy-synchronization problem;
   - **Plain TypeScript / generic Store**: derive the view model on demand from an authoritative state snapshot through pure selector functions.

**First confirm that the data needed for derivation is complete.** When all orders are held locally, the count can be obtained from the filtered result. When the server returns only the current page, `rows.length` can only represent the number of items on this page. Query totals, permission decisions, settlement prices, and the like must retain the authoritative result and its applicable conditions; they must not be guessed from partial data.

## Rationale and typical failure consequences

Once copies of the same business fact are stored in multiple places, the system must manually keep the copies in sync along every update path (addition, deletion, bulk refresh, filtering, sorting, clearing, and error recovery). As features evolve, some path will inevitably be missed, producing defects that are hard to reproduce:

- **State drift**: the backend refreshes the `rules` list and updates a rule's title or constraint level, but `selectedRule` holds a copy of the old object, so the list on the left shows the new title while the detail pane on the right still shows the old content;
- **Extra renders and timing flicker**: using a side-effect hook to synchronize `query` into `filteredRules` state first renders one frame with the old `filteredRules` (producing a wrong empty state or flicker), then triggers a second render before the new result appears;
- **State-synchronization loops**: two states that are copies of each other write back to one another inside side effects, easily triggering infinite re-renders or race-condition overwrites.

## Positive example

```ts
export interface RuleSummary {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考';
}

// Source-of-truth state holds only the minimal orthogonal set: all rules, search term, level filter, currently selected ID
export interface ExplorerCanonicalState {
  readonly rules: readonly RuleSummary[];
  readonly query: string;
  readonly levelFilter: 'ALL' | '强制' | '推荐' | '参考';
  readonly selectedRuleId: string | null;
}

export interface ExplorerDerivedView {
  readonly filteredRules: readonly RuleSummary[];
  readonly totalCount: number;
  readonly matchedCount: number;
  readonly selectedRule: RuleSummary | null;
}

// Derived on the fly by pure functions (same idea in a React render body, Vue/Angular computed, Svelte $derived)
export function deriveExplorerView(state: ExplorerCanonicalState): ExplorerDerivedView {
  const normalizedQuery = state.query.trim().toLowerCase();

  const filteredRules = state.rules.filter((rule) => {
    const levelMatched = state.levelFilter === 'ALL' || rule.level === state.levelFilter;
    if (!levelMatched) {
      return false;
    }
    if (normalizedQuery === '') {
      return true;
    }
    return (
      rule.id.toLowerCase().includes(normalizedQuery) ||
      rule.title.toLowerCase().includes(normalizedQuery)
    );
  });

  // The selected detail is derived from the full `rules` list: it may stay after being filtered out; whether to keep it is a product decision.
  // That differs from a batch-operation target, which counts visible rows only (see FE-CMP-003): filtered out means not counted.
  // If the product requires clearing the detail when filtered out, clear selectedRuleId on filter change
  const selectedRule =
    state.selectedRuleId === null
      ? null
      : (state.rules.find((rule) => rule.id === state.selectedRuleId) ?? null);

  return {
    filteredRules,
    totalCount: state.rules.length,
    matchedCount: filteredRules.length,
    selectedRule
  };
}
```

The level values are 强制 (mandatory), 推荐 (recommended), and 参考 (reference).

## Negative example

```ts
// Violation: filteredRules and matchedCount — both computable — plus the whole selectedRule object, all stored as parallel mutable copies
export class RedundantExplorerStore {
  rules: RuleSummary[] = [];
  query = '';
  filteredRules: RuleSummary[] = [];
  matchedCount = 0;
  selectedRule: RuleSummary | null = null;

  setRules(nextRules: RuleSummary[]): void {
    this.rules = nextRules;
    // Defect 1: updating the source data without syncing filteredRules, matchedCount, and selectedRule immediately drifts the state
  }

  selectRule(rule: RuleSummary): void {
    // Defect 2: caching a whole-object copy leaves selectedRule on the old snapshot after the source list refreshes titles or status
    this.selectedRule = { ...rule };
  }

  setQuery(nextQuery: string): void {
    this.query = nextQuery;
    this.filteredRules = this.rules.filter((item) => item.title.includes(nextQuery));
    // Defect 3: forgetting to sync matchedCount makes the UI count disagree with the number of list rows
  }
}
```

## Exceptions and non-applicability

- **Local form-editing drafts**: while the user is editing a form that has not yet been submitted, the initial data passed in by the parent (such as `initialDraft`) represents the "starting point of editing" rather than a real-time mirror; in this case maintaining a local editable copy and writing it back to the authoritative source on save is a reasonable design, but the boundary must be delimited by clear naming (`initial*` / `default*`) and a controlled reset mechanism.
- **Caching expensive pure derivations**: if performance profiling confirms that a derived computation (such as building an inverted index over tens of thousands of rows) actually causes interaction frame drops, prefer the framework's official memoized derivation primitives (`computed`, `$derived`, `useMemo`) rather than demoting the derived result to mutable copy state manually synchronized through side effects. Vue/Angular `computed` and `$derived` are semantic caches; React `useMemo` is not — its cache may be discarded, so do not rely on it skipping computation for correctness or a performance floor.

## Verification and coverage boundaries

Replace the full set of 56 items with the 6 items of the last page returned by the server. The page should distinguish the 6 items on this page from the total of 56 items. If the protocol does not return a total, display the known range or the next-page state.

- **Manual review only (`manual-only`)**: a generic static checker cannot automatically determine across frameworks whether a given field is an independent business draft or derivable redundant state, so this rule is marked `manual-only` at the cross-framework layer (for framework-specific anti-pattern checks, such as Vue `vue/no-side-effects-in-computed-properties`, see the framework-specific rules in Chapters 07–10).
- **Verification recommendation**: in state-module unit tests, explicitly verify that "after the source list is refreshed, the filtered view, the statistics, and the selected item's details always remain consistent", without manually calling any additional synchronization method.
