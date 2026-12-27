## Requirements

1. **Model state and derivation consistently with Svelte 5 Runes**:
   - New and migrated Svelte 5 components declare inputs with `$props()`. Components and `.svelte.ts` / `.svelte.js` reactive modules manage source state with `$state` or `$state.raw` and express derived values with `$derived(expr)` or `$derived.by(() => { ... })`. Ordinary modules cannot call the component-only `$props()`.
2. **Keep `$derived` / `$derived.by` pure and side-effect free**:
   - Inside `$derived` and `$derived.by`, **never** modify any other `$state` variable (the Svelte 5 runtime actively throws a `state_unsafe_mutation` error), start async requests, modify the DOM, or mutate upstream arrays/objects in place (such as `items.sort()`);
   - When sorting, reversing, or grouping is needed, compute from a copy first (such as `[...items].sort(...)`) and return a new derived value.
3. **Strictly distinguish Runes mode from legacy mode boundaries; no mixing**:
   - In Svelte 5, once a component uses any Rune (`$state`, `$derived`, `$props`, `$effect`, etc.) or the project configuration enables `compilerOptions: { runes: true }` (SvelteKit 3 removed `svelte.config.js`; put it in the `sveltekit()` plugin options in `vite.config`. Non-Kit plain Vite projects use `svelte.config.js` or the `svelte()` plugin options — do not point a Kit 3 project at the dead config file), the component enters **Runes mode**;
   - **Never** mix Runes with Svelte 4 legacy syntax (`export let`, `$: ...` reactive statements, `$$props`, `$$restProps`) in the same component. `createEventDispatcher` is deprecated in Svelte 5, and new Lingxiao-edition components use callback props. This choice differs in nature from the compiler prohibiting `$:`.
   - When gradually migrating legacy Svelte 4 components, **complete single-component migration** is the minimum delivery unit; half-migrated mixing is prohibited.

## Rationale and typical failure consequences

Svelte 4's `$:` relies on compile-time static syntax analysis, effective only at the top level of `.svelte` files, easily losing dependency tracking through indirect function calls, with obscure semantics for object-property modification and conditional execution. Svelte 5 Runes (`$state` / `$derived`) switch to a fine-grained runtime signal graph, with cross-`.svelte.ts`-file reuse, lazy computation, and precise tracking.

Mixing the two modes or breaking `$derived` purity leads to:

- **Compile failure and semantic conflict**: writing `$:` or `export let` in a Runes-mode component directly triggers a Svelte 5 compiler error, interrupting the build or splitting the team's mental model;
- **Runtime `state_unsafe_mutation` crashes**: writing other signals during `$derived` computation may trigger runtime exceptions. An earlier syntax error in the negative example blocks execution; remove the legacy syntax separately and read the derived value, then check the runtime error;
- **Silent pollution of upstream data sources**: calling `rules.sort(...)` inside `$derived` to rewrite a `$state` array in place triggers excess dependency invalidation and may even cause render infinite loops.

## Positive example

```svelte
<script lang="ts">
  interface RuleSummary {
    readonly id: string;
    readonly title: string;
    readonly priority: number;
  }

  interface Props {
    rules: readonly RuleSummary[];
    onSelect: (ruleId: string) => void;
  }

  // Compliant: use Svelte 5 Runes throughout ($props / $state / $derived / $derived.by)
  let { rules, onSelect }: Props = $props();
  let keyword = $state('');
  let sortAsc = $state(true);

  const normalizedKeyword = $derived(keyword.trim().toLowerCase());

  // Compliant: $derived.by stays pure and side-effect-free, sorting a copy, without mutating the input
  const visibleRules = $derived.by(() => {
    const filtered = rules.filter((item) =>
      item.title.toLowerCase().includes(normalizedKeyword)
    );
    return filtered.sort((a, b) =>
      sortAsc ? a.priority - b.priority : b.priority - a.priority
    );
  });
</script>

<section>
  <label>筛选规则<input type="search" bind:value={keyword} /></label>
  <button type="button" onclick={() => (sortAsc = !sortAsc)}>
    排序：{sortAsc ? '升序' : '降序'}（共 {visibleRules.length} 条）
  </button>
  <ul>
    {#each visibleRules as rule (rule.id)}
      <li>
        <button type="button" onclick={() => onSelect(rule.id)}>{rule.title}</button>
      </li>
    {/each}
  </ul>
</section>
```

筛选规则 means “Filter rules.” 排序 shows the sort order, 升序 (ascending) or 降序 (descending), alongside the total count.

## Negative example

```svelte
<script lang="ts">
  interface MutableRule {
    id: string;
    title: string;
    priority: number;
  }

  // Violation 1: mixing legacy Svelte 4 export let with Svelte 5 $state Runes in one component
  export let rules: MutableRule[] = [];

  let keyword = $state('');
  let computeCount = $state(0);

  // Violation 2: still writing legacy $: reactive statements in a Runes-enabled component
  $: filteredLegacy = rules.filter((item) => item.title.includes(keyword));

  // Violation 3: mutating the input array in place inside $derived.by and writing to external $state (triggers state_unsafe_mutation)
  const impureRules = $derived.by(() => {
    computeCount += 1;
    return rules.sort((a, b) => a.priority - b.priority);
  });
</script>

<p>{filteredLegacy.length} / {impureRules.length} / {computeCount}</p>
```

## Exceptions and non-applicability

- **Legacy Svelte 4 components during gradual migration**: in large legacy projects upgrading from Svelte 4 to Svelte 5, during the transition stage without globally forced `compilerOptions.runes: true`, untouched old components may keep `export let` and `$:` old mode for the whole file; once a component is modified to introduce any Rune, whole-file migration must be completed at the same time.
- **Not applicable to non-Svelte 5 versions**: historical repositories staying on Svelte 4 have no Runes syntax and should be maintained per Svelte 4 official documentation with a separate upgrade plan.

## Verification and coverage boundaries

- **Current verification status (`manual-only`)**: this repository integrates `svelte-check@4.8.1` and `eslint-plugin-svelte@3.24.1` in the isolated dependency subproject `examples/svelte-kit/` (Svelte `5.61.1` + SvelteKit `3.5.2`) and accepts through `scripts/verify-examples.mjs`; the root repository's default `npm run lint` does not directly check `.svelte` files, and the whole-repository baseline still relies on manual review combined with subproject gates.
- **Downstream engineering supplements and coverage boundaries**: downstream Svelte 5 projects should enable `compilerOptions: { runes: true }` according to migration progress, run `svelte-check`, and integrate `eslint-plugin-svelte`; the compiler can block syntax mixing and the runtime may reject signal writes during derivation, but hidden side effects or in-place array sorting triggered through external utility functions are hard to identify statically, so unit tests and code review are the backstop.
