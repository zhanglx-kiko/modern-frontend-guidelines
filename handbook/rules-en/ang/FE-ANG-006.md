## Requirements

1. **Strict template type checking must be enabled** (LX engineering convention; see the source boundary): `angularCompilerOptions` in `tsconfig.json` must enable `strictTemplates: true` and `strictInjectionParameters: true` (together with TypeScript `strict: true`); disabling strict template checking to accommodate legacy template errors is prohibited. `strictInputAccessModifiers` is optional hardening, outside this rule's mandatory scope, and must be noted as optional when it appears in examples.

For the toolchain version matrix (Node/TypeScript/RxJS compatibility ranges) see `FE-ENG-001`; for subscription and resource teardown see `FE-ANG-002`.

## Rationale and typical failure consequences

- **Disabling `strictTemplates` lets template type defects through**: with strict template checking off, null dereferences in templates, wrong `@Input` types, and mistyped event payloads pass compilation silently and only surface online at runtime as `TypeError`s or misplaced rendering.

## Positive example

Together with the strict Angular compilation baseline in `tsconfig.json` (where `strictInputAccessModifiers` is optional hardening, not a mandatory item of this rule):

```json
{
  "compilerOptions": {
    "strict": true
  },
  "angularCompilerOptions": {
    "strictInjectionParameters": true,
    "strictInputAccessModifiers": true,
    "strictTemplates": true
  }
}
```

## Negative example

```json
{
  "compilerOptions": {
    "strict": false
  },
  "angularCompilerOptions": {
    "strictTemplates": false
  }
}
```

The negative example disables strict checking to accommodate legacy template errors: template null dereferences and wrong input types all pass compilation silently.

## Exceptions and non-applicability

- **Pure runtime-assembled templates**: in the rare custom scenarios where templates are assembled at runtime, they are outside compile-time template checking and need runtime validation and tests as a safety net; this does not justify disabling the project-wide strict baseline.
- **Non-Angular projects**: this rule constrains only projects using the Angular compiler (ngc).

## Verification and coverage boundaries

- **Current verification state (`partial`)**: this repository's isolated sample `examples/angular/` installs Angular `22.3.3`, TypeScript `6.0.3`, and `strictTemplates: true`, verified through `scripts/verify-examples.mjs` builds.
- **Downstream measures and coverage boundary**: downstream Angular 22 projects should include `ng build` / `ngc` (with `strictTemplates: true`) as a blocking CI gate; confirming `tsconfig.json` has not downgraded the strict options relies on manual review.
