## Requirements

1. **Keep components single-responsibility and clearly layered**:
   - Reasonably separate **reusable presentation/basic-interaction components** (focused on visual structure, keyboard accessibility, and controlled event output) from the **business container/orchestration layer** (responsible for data requests, state-machine coordination, routing, and permission decisions);
   - A single component should not simultaneously take on network requests, complex data formatting, multi-way form validation, global-state write-back, and multi-section DOM assembly; when a component's responsibilities bloat, split it along independent business units or pure helper functions.
2. **Adhere to a unidirectional data-flow input/output contract**:
   - Data is passed top-down through read-only inputs (`props` / `input()` / constructor parameters), and change intent is handed back bottom-up to the state owner through semantic callbacks or explicit events (`onFilterChange`, `emit('select', id)`) for handling;
   - **A child component must not directly modify input values passed in by the parent or tamper in place with their nested object/array fields**, ensuring that the state-change path is unique and traceable.
   - **IME composition rule (same as `FE-REACT-005` and `FE-VUE-001`)**: the parent must not transform input per keystroke (such as trim/uppercase) and write it back; apply transforms on blur or submit. When external sync is truly needed, the component tracks composition state, does not write back into the input during composition, and syncs the latest external value after composition ends.
3. **Prefer reusing existing base components and avoid parallel wrappers**:
   - Before writing a new page, form, or overlay (especially during AI-assisted coding, in conjunction with `FE-AGT-002`), first search the current repository for existing base UI components and design-system primitives and prefer reusing them;
   - Do not copy a parallel wrapper that only changes the class name or color without checking existing components first (for example, having `SearchInput`, `NewSearchInput`, and `CustomSearchBox` coexist); when a new component is truly needed, state the difference in review (this rule is recommended-level: reuse is the default direction, not a hard ban).
4. **When designing a public API, write two call sites first.** Make clear the input defaults, when events fire, whether the payload is a snapshot, whether external updates re-emit events, and which actions stop when disabled. Express mutually exclusive modes with a discriminated input type, not with several mutually contradictory switches.

**Use one real task to decide the scope of reuse.** When asked to "add a delete confirmation to the detail page", first find the existing dialog on the list page and check title association, the dangerous action, duplicate-submission prevention while waiting, retention on failure, and focus return on close. If only the button text differs, pass in the copy. If different permissions or partial success in a batch are needed, put the business branching at the call site.

## Rationale and typical failure consequences

- **Implicit reverse modification destroys predictability**: a child component directly executing `props.filters.keyword = ''` bypasses the parent's state machine, validation logic, and logging hooks, causing occasional desynchronization in neighboring sibling components or derived computations, with no way during troubleshooting to find who changed the data;
- **Monolithic components are hard to test and evolve**: once `fetch`, debouncing, error retries, permission decisions, and a 500-line template are all crammed into one component, unit tests are forced to construct the entire network and global environment, and a minor UI adjustment may drag in core business regressions;
- **Parallel wrappers split the experience and accessibility baseline**: if different pages each hand-write their own buttons, dialogs, or search bars, this not only multiplies style and maintenance volume but also causes already-fixed focus management, keyboard support, and `320px` reflow to regress entirely in the newly created parallel component.

## Positive example

```ts
export interface FilterBarInput {
  readonly query: string;
  readonly activeLevel: 'ALL' | '强制' | '推荐' | '参考';
  readonly disabled?: boolean;
}

export interface FilterBarEvents {
  readonly onQueryChange: (nextQuery: string) => void;
  readonly onLevelChange: (nextLevel: FilterBarInput['activeLevel']) => void;
  readonly onReset: () => void;
}

// Compliant: the base presentational component only receives read-only input and emits clearly-named callbacks; it sends no requests and mutates no input in place.
// The caller provides the levelGroup container and buttons with data-level; this component supplies
// the roles and keyboard model — writing aria-checked alone does not make the markup valid.
export function bindFilterBarView(
  elements: {
    readonly input: HTMLInputElement;
    readonly resetButton: HTMLButtonElement;
    readonly levelGroup: HTMLElement;
    readonly levelButtons: readonly HTMLButtonElement[];
  },
  initialInput: FilterBarInput,
  events: FilterBarEvents
): { readonly update: (nextInput: FilterBarInput) => void; readonly dispose: () => void } {
  const controller = new AbortController();
  const { signal } = controller;
  let latest = initialInput;
  let composing = false;

  const syncInput = (): void => {
    // No write-back during composition: a per-keystroke parent transform (trim/uppercase) or an external
    // change would break the IME and make the cursor jump; transform on blur/submit, and let
    // compositionend sync once from the latest external value
    if (!composing && elements.input.value !== latest.query) {
      elements.input.value = latest.query;
    }
  };

  const applyView = (input: FilterBarInput): void => {
    latest = input;
    syncInput();
    elements.input.disabled = Boolean(input.disabled);
    elements.resetButton.disabled = Boolean(input.disabled);

    for (const btn of elements.levelButtons) {
      const checked = btn.dataset.level === input.activeLevel;
      btn.setAttribute('aria-checked', String(checked));
      // Roving tabindex: one Tab stop in the group; arrow keys move within it
      btn.tabIndex = checked ? 0 : -1;
      btn.disabled = Boolean(input.disabled);
    }
  };

  // A mutually exclusive single-choice group uses radio semantics, not aria-pressed toggle semantics
  elements.levelGroup.setAttribute('role', 'radiogroup');
  for (const btn of elements.levelButtons) btn.setAttribute('role', 'radio');

  elements.input.addEventListener(
    'compositionstart',
    () => {
      composing = true;
    },
    { signal }
  );
  elements.input.addEventListener(
    'compositionend',
    () => {
      composing = false;
      syncInput();
    },
    { signal }
  );
  elements.input.addEventListener(
    'input',
    () => {
      events.onQueryChange(elements.input.value);
    },
    { signal }
  );
  elements.resetButton.addEventListener(
    'click',
    () => {
      events.onReset();
    },
    { signal }
  );

  const VALID_LEVELS: ReadonlySet<string> = new Set(['ALL', '强制', '推荐', '参考']);
  const isValidLevel = (value: string | undefined): value is FilterBarInput['activeLevel'] =>
    value !== undefined && VALID_LEVELS.has(value);

  const selectButton = (btn: HTMLButtonElement): void => {
    if (btn.disabled) return;
    const nextLevel = btn.dataset.level;
    if (isValidLevel(nextLevel)) events.onLevelChange(nextLevel);
  };
  for (const btn of elements.levelButtons) {
    btn.addEventListener('click', () => selectButton(btn), { signal });
  }

  // Radio keyboard model: arrows move and select, Home/End jump to the ends; skip disabled items
  elements.levelGroup.addEventListener(
    'keydown',
    (event) => {
      const enabled = elements.levelButtons.filter((btn) => !btn.disabled);
      const current = enabled.indexOf(document.activeElement as HTMLButtonElement);
      if (current < 0 || enabled.length === 0) return;
      let next: number;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
        next = (current + 1) % enabled.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
        next = (current - 1 + enabled.length) % enabled.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = enabled.length - 1;
      else return;
      event.preventDefault();
      enabled[next].focus();
      selectButton(enabled[next]);
    },
    { signal }
  );

  applyView(initialInput);
  return { update: applyView, dispose: () => controller.abort() };
}
```

## Negative example

```ts
export interface MutableFilterState {
  query: string;
  activeLevel: string;
  results: unknown[];
}

// Violation 1: a basic filter control mutates the parent's mutable state object in place, breaking one-way data flow
// Violation 2: coupling network requests directly inside a presentational control makes the component unreusable and hard to test in isolation
export function mountCoupledFilterBarBad(
  inputEl: HTMLInputElement,
  parentState: MutableFilterState
): void {
  inputEl.addEventListener('input', () => {
    parentState.query = inputEl.value;
    void fetch(`/api/rules?q=${encodeURIComponent(parentState.query)}`)
      .then((res) => res.json())
      .then((data) => {
        parentState.results = data as unknown[];
      });
  });
}
```

## Exceptions and non-applicability

- When using a framework's official controlled two-way binding syntax in Vue (`defineModel()` / `v-model`), Angular (`model()`), or Svelte (`$bindable()`), change events and state ownership remain constrained by the framework's explicit protocol and may be adopted normally per the framework specification; however, you still must not bypass the protocol to directly modify deep fields of a parent object in place.
- A simple page-level view with no cross-page reuse need and short, clear code does not need to force 40 lines of code into multiple layers of transparent forwarding components for the sake of formal layering.
- If an existing base component really does have architectural defects, accessibility gaps, or a completely different interaction contract, a new independent component may be created after review, with the replacement/migration plan recorded.

## Verification and coverage boundaries

Run the old entry point and the new entry point side by side. Cancellation should return focus in each case; after a rejection, the current object should be retained and recovery should be allowed. If reuse would require passing routing, a permission table, and an API address into a generic component, prefer extracting a smaller interaction part.

- **Manual review only (`manual-only`)**: component responsibility boundaries, data-flow clarity, and whether a component constitutes a parallel duplicate wrapper of an existing base component are design-layer review topics and must be controlled through manual code review at the cross-framework layer (for the static interception rule against directly rewriting `props` in Vue single-file components, see the framework-specific rule `FE-VUE-001` in Chapter 08).
- **Review focus**: check whether the existing component library was inventoried before adding a component directory, whether input objects are annotated `readonly` to prevent in-place modification, and whether the presentation component can be verified purely through inputs/event callbacks without starting back-end services.
