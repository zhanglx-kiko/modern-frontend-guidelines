## Requirements

1. **Choose the lightest repository topology by real reuse and release boundaries**:
   - **Single standalone project**: for a single business application with no external package publishing or multi-end reuse needs, prefer a single root `package.json` with clear internal module layering (see `FE-ARCH-001`), avoiding premature multi-layer package orchestration;
   - **Workspace (monorepo)**: when multiple front-end applications share the same design system, API contracts, or base utility libraries and need atomic cross-package changes, unified toolchain versions, and integration acceptance, prefer the package manager's native Workspace capability for unified management;
   - **Independent sub-project isolation**: when one repository contains conflicting framework major versions, mutually exclusive TypeScript or compiler-plugin peer ranges, or subsystems with entirely different lifecycles (such as a new application and a legacy admin slated for decommissioning), prefer isolating installation and builds in independent directories, independent `package.json`, and independent authoritative lockfiles, avoiding forcing conflicting dependencies into the same root dependency tree (this rule is reference-level; see FE-ENG-001 for the forced-install parameter prohibition).
2. **Legacy architecture rework prefers gradual evolution over blind rewriting**:
   - For legacy front-end projects with high business complexity or continuous iteration, prefer gradual replacement along route entry points, business vertical slices, or independent component boundaries (the strangler pattern), ensuring every stage has a genuinely runnable artifact, an automated regression baseline, and a clear rollback path;
   - Before inventorying hidden business rules and equivalence acceptance cases, avoid big-bang whole rewrites that freeze business requirements for months.
3. **Record the architecture decision boundaries**:
   - When adjusting repository topology or introducing independent isolation directories, note in the architecture documentation each sub-project's responsibility ownership, its respective verification commands, the shared-contract approach, and the final exit conditions for temporary isolation directories.

Review directory reorganization and behavior changes separately; for a worked example of splitting filter-condition state ownership from route to request to list, see FE-ARCH-003 — not repeated here.

## Rationale and typical failure consequences

- **Blindly following the monorepo trend**: splitting many internal packages "for the sake of splitting" and introducing a heavy task orchestrator while there is only a single Web application causes duplicated configuration, lengthy build chains, IDE type-navigation lag, and sharply higher newcomer onboarding costs;
- **Ignoring real dependency conflicts**: forcing sub-projects depending on different major versions of React/Vue/Angular or mutually exclusive TypeScript versions into a single root `package.json` often forces the team to use `--legacy-peer-deps`, downgrade checks, or turn off strict type checking, causing hard-to-locate runtime failures;
- **Rewriting from scratch without a baseline**: old systems contain large amounts of edge business judgment and historical compatibility logic; large-scale rewrites detached from gradual delivery often drift from continuously changing new requirements over a long development cycle, finally becoming hard to switch over or erupting in widespread regressions after launch.

## Positive example

Each workspace should carry its own `verify` script, and a missing one should fail the root verification (do not silently skip with `--if-present`, consistent with FE-GATE-002's guard against false greens; this rule is reference-level, and the mandatory requirement lives in FE-GATE-002); the legacy sub-project's `npm ci` reinstall and verification run separately, with reinstall cost and destructiveness (rebuilding the dependency directory) arranged on their own, not reinstalling on every verification.

```json
{
  "name": "commerce-platform-root",
  "private": true,
  "engines": {
    "node": "^24.15.0"
  },
  "workspaces": [
    "packages/contracts",
    "packages/ui-tokens",
    "apps/storefront",
    "apps/merchant-portal"
  ],
  "scripts": {
    "verify:workspace": "npm run verify --workspaces",
    "verify:legacy": "npm --prefix legacy-admin run verify"
  }
}
```

```text
# Example of directory boundaries for gradual evolution:
# - packages/* and apps/* share one toolchain and workspace lockfile, holding stable public contracts and new business apps
# - legacy-admin/ depends on a mutually exclusive legacy framework, so it is isolated in its own directory with its own lockfile and migrated route-slice by route-slice into apps/merchant-portal, never mixing dependency trees
commerce-platform/
  package.json
  package-lock.json
  packages/
    contracts/
    ui-tokens/
  apps/
    storefront/
    merchant-portal/
  legacy-admin/          # Isolated separately, excluded from the root workspaces; the whole directory retires once migration completes
    package.json
    package-lock.json
```

## Negative example

```json
{
  "name": "single-landing-page-overengineered",
  "private": true,
  "workspaces": [
    "packages/button-color",
    "packages/date-format-one-liner",
    "packages/header-title",
    "apps/legacy-v1-conflicting-ts",
    "apps/modern-v2-latest-ts"
  ],
  "scripts": {
    "install:fix": "npm install --legacy-peer-deps",
    "rewrite:all": "echo 'Freeze features for 6 months and rewrite everything from scratch'"
  }
}
```

The negative example above, on one hand, over-splits a single simple site's scattered functions into tiny packages with no reuse value, and on the other forces new and old systems with mutually exclusive TypeScript and framework versions into the same Workspace, installable only via `--legacy-peer-deps`, while attempting a whole rewrite from scratch without a gradual switching mechanism.

## Exceptions and non-applicability

- This rule is a **[reference]**-level practice guide; the specific repository topology depends on team size, cross-application reuse frequency, CI build resources, and security permission isolation requirements.
- If the team already has a mature multi-repository publishing and automated version-upgrade process, and cross-team independent authorization is the primary need, there is no need to force-merge into a single-repository monorepo.

## Verification and coverage boundaries

Verify by topology: in a clean checkout (no `node_modules`), clean-install each sub-project from its own lockfile and run its own `verify`, confirming shared workspaces use only the root lockfile and isolated sub-projects do not depend on the root dependency tree. Then run a negative check: temporarily rename or remove one workspace's `verify` script and confirm the root `verify:workspace` fails explicitly instead of silently skipping it; the legacy sub-project's verification command passes on its own, and its retirement conditions are recorded in the architecture documentation.

- **Manual review only (`manual-only`)**: repository topology reasonableness and migration-path feasibility cannot be judged by static code checkers; assess them in architecture review (RFC/ADR) together with the dependency version matrix, build time, and rollback plan.
