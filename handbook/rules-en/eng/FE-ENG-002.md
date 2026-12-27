## Requirements

1. **Strictly distinguish build compilation targets, runtime capabilities, and the actually tested scope**:
   - A **build compilation target** (such as TypeScript `target`, Vite `build.target`, or a CSS transpilation target) only controls syntax transpilation and **usually does not automatically inject runtime polyfills for missing browser Web APIs or new standard-library methods**;
   - When choosing browser runtime APIs and CSS features, refer to **Web Platform Baseline** to assess support status: prefer `Widely Available` features; for `Newly Available` or experimental capabilities, runtime feature detection and graceful degradation must be explicitly implemented, or a controlled polyfill introduced after assessment;
   - Never claim that "configuring `chrome111` / `firefox114` / `safari16.4` build targets" means "actually tested and passing on all of the above browsers".
2. **For the public environment-variable and secret boundary, see the main rule FE-SEC-002**: delivery timing of public variables and the ban on secrets in them are governed uniformly by FE-SEC-002; this rule does not repeat those requirements.
3. **For third-party dependency assessment, see the main rule FE-ENG-003**: the necessity, licensing, maintenance, install scripts, transitive dependencies, and bundle-size assessment for adding/upgrading dependencies are all carried out and recorded under FE-ENG-003; this rule does not repeat those requirements, to avoid maintenance drift in two places.

## Rationale and typical failure consequences

- **Confusing compilation targets with runtime capabilities**: calling a newer Web API in source (for example certain new standard collection methods or experimental DOM APIs) builds successfully, but an older supported browser throws a `TypeError` directly at runtime, causing a blank core page;
- **Disordered dependency bloat and supply-chain risk**: introducing, for a few lines of simple formatting or validation logic, a package that has not been updated for years, has unclear licensing, or carries dozens of deep transitive dependencies significantly increases initial-load JS size, slows the build, and expands the security-vulnerability and compliance risk surface.

## Positive example

```ts
// Runtime feature detection: do not rely on build.target to guess that a browser necessarily has a runtime API
export async function copyShareLink(url: string): Promise<'copied' | 'manual-fallback'> {
  const writeText =
    typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function'
      ? navigator.clipboard.writeText.bind(navigator.clipboard)
      : undefined;
  if (!writeText) {
    return 'manual-fallback';
  }
  try {
    await writeText(url);
    return 'copied';
  } catch (error) {
    const errorName =
      error && typeof error === 'object' && 'name' in error && typeof error.name === 'string'
        ? error.name
        : undefined;
    if (errorName === 'NotAllowedError' || errorName === 'SecurityError') {
      return 'manual-fallback';
    }
    throw error;
  }
}
```

## Negative example

```ts
// Violation: assuming a modern build.target guarantees the corresponding runtime APIs exist, and calling them with no capability detection
export async function copyWithoutDetection(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}
```

The negative example above does not check the availability of `navigator.clipboard` in the target runtime environment; in a non-secure context or a restricted host it throws a runtime exception directly.

## Exceptions and non-applicability

- An application running only in a controlled intranet fixed-kernel container (such as an internal desktop shell with a clearly locked version number) may use the corresponding runtime APIs according to the actually tested fixed kernel version, but the applicable host restriction must still be noted in the architecture documentation.
- Pure build-time Node development dependencies do not count toward the initial browser bundle size, but their open-source license, Node compatibility range, and supply-chain source reliability must still be checked.

## Verification and coverage boundaries

- **Manual review only (`manual-only`)**: whether build-target declarations match actual runtime capabilities cannot be automatically judged by a generic syntax linter.
- Real browser runtime tests are recommended as the backstop.
