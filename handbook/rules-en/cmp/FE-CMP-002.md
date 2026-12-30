## Requirements

1. **Keep components single-responsibility and clearly layered**:
   - Keep **reusable presentation/basic-interaction components** (focused on visual structure, keyboard accessibility, and controlled event output) from the **business container/orchestration layer** (responsible for data requests, state-machine coordination, routing, and permission decisions);
   - A single component should not simultaneously take on network requests, complex data formatting, multi-field form validation, global-state write-back, and multi-section DOM assembly; when a component's responsibilities bloat, split it along independent business units or pure helper functions.
2. **Adhere to a unidirectional data-flow input/output contract**:
   - Data is passed top-down through read-only inputs (`props` / `input()` / constructor parameters), and change intent is handed back bottom-up to the state owner through semantic callbacks or explicit events (`onFilterChange`, `emit('select', id)`) for handling;
   - **A child component must not directly modify input values passed in by the parent or mutate their nested object/array fields in place**, ensuring that the state-change path is unique and traceable.
   - **IME composition rule (same as `FE-REACT-005` and `FE-VUE-001`)**: the parent must not transform input per keystroke (such as trim/uppercase) and write it back; apply transforms on blur or submit. When external sync is truly needed, the component tracks composition state, does not write back into the input during composition, and syncs the latest external value after composition ends.
3. **When designing a public API, write two call sites first.** Make clear the input defaults, when events fire, whether the payload is a snapshot, whether external updates re-emit events, and which actions stop when disabled. Express mutually exclusive modes with a discriminated input type, not with several mutually contradictory switches.

Before adding a component, prefer reusing existing base components and avoid parallel wrappers; see the main rule `FE-AGT-002`. This rule does not repeat those requirements.

## Rationale and typical failure consequences

- **Implicit reverse modification destroys predictability**: a child component directly executing `props.filters.keyword = ''` bypasses the parent's state machine, validation logic, and logging hooks, causing occasional desynchronization in neighboring sibling components or derived computations, with no way during troubleshooting to find who changed the data;
- **Monolithic components are hard to test and evolve**: once `fetch`, debouncing, error retries, permission decisions, and a 500-line template are all crammed into one component, unit tests are forced to construct the entire network and global environment, and a minor UI adjustment may drag in core business regressions;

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

// Compliant: the base presentational component takes read-only input and emits clearly named callbacks; it fires no requests and never mutates its inputs.
// The caller provides the levelGroup container and buttons with data-level; this component supplies
// the roles and keyboard model — aria-checked on its own doesn't make the pattern work.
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

  if (
    !elements.levelGroup.getAttribute('aria-label') &&
    !elements.levelGroup.getAttribute('aria-labelledby')
  ) {
    throw new Error('radiogroup 必须提供 aria-label 或 aria-labelledby');
  }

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
      const nextButton = enabled[next];
      if (!nextButton) return;
      nextButton.focus();
      selectButton(nextButton);
    },
    { signal }
  );

  applyView(initialInput);
  return { update: applyView, dispose: () => controller.abort() };
}
```

The filter accepts 强制 (mandatory), 推荐 (recommended), and 参考 (reference), along with `ALL`.

## Negative example

```ts
export interface MutableFilterState {
  query: string;
  activeLevel: string;
  results: unknown[];
}

// Violation 1: a plain filter control mutates the parent's state object in place, breaking one-way data flow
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

## Verification and coverage boundaries

Run the old entry point and the new entry point side by side. Cancellation should return focus in each case; after a rejection, the current object should be retained and recovery should be allowed.

- **Manual review only (`manual-only`)**: component responsibility boundaries and data-flow clarity are design-layer review topics and must be controlled through manual code review at the cross-framework layer (for the static interception rule against directly rewriting `props` in Vue single-file components, see the framework-specific rule `FE-VUE-001` in Chapter 08).
- **Review focus**: check whether input objects are annotated `readonly` to prevent in-place modification, and whether the presentation component can be verified purely through inputs/event callbacks without starting back-end services.
