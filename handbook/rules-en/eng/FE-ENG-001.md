## Requirements

1. **Pin the supported Node.js LTS and package-manager compatibility range**:
   - The supported **Node.js LTS** and package-manager range must be explicitly declared in `engines.node` and `engines.npm` in `package.json` (or the chosen package manager's equivalent constraint, together with `.nvmrc` and the `packageManager` field); `packageManager` is only a declaration, so CI must verify that the package-manager version actually running matches the declaration: pnpm/yarn may enable Corepack to fetch the declared version, but note Corepack only ships with Node up to before 25 (`<25.0.0`) — from Node 25 on it is no longer bundled, so pnpm/yarn projects on 25+ must install Corepack manually first (for example `npm install -g corepack` in CI) before `corepack enable`, or pin and verify the package-manager version some other way; do not assume it is there out of the box; npm's Corepack shim is not enabled by default and `corepack enable` does nothing for npm, so npm projects must pin the Node version (npm ships with Node, e.g. via setup-node) and verify `npm --version` against the declaration — Corepack must not be presented as the way to pin npm. That range must also fall within the real intersection of the `engines` declared by the project's core toolchain (builder, test runner, lint, and type checker);
   - Broad ranges without an upper major-version bound (such as `>=20.0.0` or `>=24.15.0`) are prohibited, so an unsupported runtime or a future breaking major version does not slip through by default; this prohibition also applies to `engines.npm` (and equivalent package-manager constraints) — `"npm": ">=11.0.0"` without an upper bound does not comply, write a bounded range such as `"npm": "^11.0.0"`.
2. **Commit and maintain a single authoritative lockfile**:
   - Each independently installed project root must commit exactly one authoritative lockfile matching the chosen package manager (one of `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, or `bun.lock`);
   - Do not mix multiple lockfiles in the same directory, and do not add the lockfile to `.gitignore`. A library-only package published externally likewise commits a lockfile so its own CI builds are reproducible; its external compatibility range is expressed by the union of `engines`, and being library-only is no reason to omit the lockfile.
3. **Ensure reproducible builds through a clean-install command**:
   - CI/CD pipelines, release builds, and cross-machine reproduction environments must use a clean-install command that strictly follows the lockfile and does not rewrite it (such as `npm ci`, `pnpm install --frozen-lockfile`, or `yarn install --immutable`);
   - When `package.json` and the lockfile are out of sync, the install step must be made to error out directly and be fixed, rather than silently re-resolving the dependency tree in CI.
4. **Strictly prohibit using `--force` or `--legacy-peer-deps` to mask dependency conflicts**:
   - On encountering `ERESOLVE`, incompatible peerDependencies versions, or a Node version mismatch, the real version matrix of the conflicting packages must be checked and the problem thoroughly resolved by upgrading, downgrading, replacing the dependency, or isolating it as an independent sub-project;
   - **Using `--force` or `--legacy-peer-deps` to forcibly bypass a conflict in local install scripts, CI configuration, the README, or agent automation commands is prohibited, as is silently enabling it via `legacy-peer-deps=true` (or equivalent) in `.npmrc`**.

5. **Observe the framework's official toolchain compatibility matrix**: projects adopting Angular `22.x` must pin the runtime environment and compiler versions inside the officially supported ranges — Node.js `^22.22.3 || ^24.15.0 || ^26.0.0`, TypeScript `>=6.0.0 <6.1.0`, and RxJS `^6.5.3 || ^7.4.0` — avoiding hidden metadata-generation or incremental-compilation errors from incompatible compiler versions. Matrix values follow the registered official Version compatibility page; re-check them when upgrading the major version and do not copy them to other major versions. Other frameworks likewise follow their own official compatibility matrices, checked together with the `engines` intersection in point 1.

**First find the installation boundary.** From the actual CI working directory, search upward for the package-manager declaration and the workspace root. A shared workspace is usually managed by the root lockfile. Independently installed sample projects may each have their own lockfile. On seeing multiple lockfiles, first check the install commands and ownership to avoid deleting the wrong one.

## Rationale and typical failure consequences

The front-end engineering toolchain (TypeScript, ESLint, Stylelint, Vite, Vitest, framework compiler plugins, and so on) has strict contract constraints on the Node runtime and peerDependencies:

- An unbounded `engines.node` lets a developer or CI image fall into an unsupported non-LTS version, causing native-module compilation failure or abnormal runtime behavior;
- Mixing multiple lockfiles or running `npm install` in CI causes different transitive-dependency minor versions to be pulled at different times and on different machines, so that a previously passing build and tests suddenly crash with no source change;
- Using `--force` or `--legacy-peer-deps` to suppress dependency-resolution errors does not eliminate the real incompatibility; instead it postpones the problem to runtime or build time, causing two copies of a framework instance to be bundled, the TypeScript language service to crash, or static-rule plugins to silently fail.

## Positive example

The following fragments show the manifest and the install job respectively. A complete project must also define a `verify` script. This example is an npm project: `packageManager` is only a declaration and Corepack does not manage npm, so the pipeline pins Node 24.24.0 via setup-node (which bundles npm 11.21.3) and verifies the actual `npm --version` against the declaration; pnpm/yarn projects instead enable Corepack and verify that package manager's version.

```json
{
  "name": "order-console-web",
  "private": true,
  "type": "module",
  "packageManager": "npm@11.21.3",
  "engines": {
    "node": "^24.15.0",
    "npm": "^11.21.3"
  },
  "devDependencies": {
    "eslint": "10.17.0",
    "stylelint": "18.2.0",
    "typescript": "6.0.3",
    "vite": "8.4.3",
    "vitest": "5.1.2"
  }
}
```

```yaml
# .github/workflows/ci.yml (key install step: clean install strictly from the single lockfile)
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: '24.24.0'
          cache: npm
      # npm is not managed through Corepack (its shim is disabled by default): it ships with the Node version pinned above, so verify the actual version
      - name: Verify actual npm version matches packageManager declaration
        run: test "$(npm --version)" = "11.21.3"
      - name: Clean install strictly from package-lock.json
        run: npm ci
      - name: Run full verification gate
        run: npm run verify
```

## Negative example

```json
{
  "name": "order-console-web",
  "private": true,
  "engines": {
    "node": ">=20.0.0"
  },
  "scripts": {
    "setup": "npm install --legacy-peer-deps",
    "ci:install": "npm install --force"
  }
}
```

```bash
# Violation: both package-lock.json and pnpm-lock.yaml are committed at the same root, and CI sidesteps the conflict with npm install --legacy-peer-deps
git ls-files "*lock*"
# package-lock.json
# pnpm-lock.yaml

npm install --legacy-peer-deps
```

The negative example above breaks four rules at once: an `engines.node` without an upper major-version bound lets through unsupported non-LTS versions; mixing dual lockfiles destroys the single source of truth for dependencies; `npm install` in CI permits transitive dependencies to drift; and `--legacy-peer-deps` / `--force` mask the real version incompatibility.

## Exceptions and non-applicability

- A publicly released general-purpose tool library or framework plugin may declare in `engines.node` an explicit union of multiple supported LTS major versions (such as `^22.22.0 || ^24.15.0`), but open-ended ranges without an upper bound are prohibited, and its own CI must still verify with a lockfile clean install.
- A legacy sub-project independently isolated in the repository for historical reasons may retain an independent `package.json` and a single lockfile in its subdirectory, but it must not be mixed with the root directory's or another package manager's lockfile.
- Using `--force` or `--legacy-peer-deps` to mask dependency incompatibility has **no exception**.
- **Non-Angular-22 major versions**: Node/TypeScript version requirements for other Angular major versions should be checked against the corresponding version's official documentation; do not apply the Angular 22 ranges directly.

## Verification and coverage boundaries

In an independent checkout, change a direct dependency to a range not satisfied in the lock. An npm project running `npm ci` should exit non-zero with the lockfile unchanged. Use a matching manifest as the control. This command rebuilds the dependency directory, so avoid destructive experiments on a workspace in use.

- **Static-check slice (`static`, `partial`)**: `scripts/check-engines-lockfile.mjs` checks three mechanically decidable things — `engines.node` is declared and is not an unbounded `>=` range, exactly one lockfile sits in the directory, and `scripts` contain no `--force`/`--legacy-peer-deps` — and is run for real against the repository root; directory fixtures are in `fixtures/lint/` (materialized from `.fixture` suffixes before running). The checker does not judge LTS status or range semantics: forms such as `*`, `>=20.0.0 || >=22.0.0`, `>=20.0.0 <99`, and `^18.0.0` (already EOL) all pass it, and it does not check the `engines.npm` upper bound or force-install flags in `.npmrc`/CI/README either — those need manual review.
- **Manual-review boundary (`manual`)**: dependency-matrix intersection calculation and semantic review of CI pipeline scripts still need a human.
- During review and handoff, check `engines.node` / `packageManager` in `package.json`, the lockfile list in repository version control, the CI workflow install command, and the actual log of re-running `npm ci` (or the corresponding package manager's frozen-lockfile install command) in a clean environment.
