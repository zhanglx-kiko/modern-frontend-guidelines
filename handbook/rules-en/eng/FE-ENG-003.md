## Requirements

Write out the gap to be solved, and first try existing platform capabilities, shared utilities, and already-installed packages. Compare candidates' official sources, maintenance and security advisories, runtime and peer dependencies, install scripts, transitive dependencies, incremental bundle size, and license obligations. Distinguish tools used only for building from code, icons, and fonts delivered with the artifact.

When upgrading, locate lockfile ownership and check direct and transitive changes. Framework upgrades must also verify toolchain configuration such as import aliases: SvelteKit 3.x no longer provides `$lib` by default, and continuing to import it without another alias triggers `module_removed_lib`; use relative paths, or confirm `package.json` already contains `"imports": { "#lib/*": "./src/lib/*" }` before using `#lib/*`, and imports must carry a file extension — write `.js` even when the source file is `.ts` (such as `#lib/server/rules-service.js`): without the extension `vite build` passes but `svelte-check` reports the module cannot be found. Scaffolding may configure it for you; do not assume every project has the mapping. Put necessary companion upgrades together and separate unrelated formatting. Save a recoverable known-good combination and verify the actual entry points and artifacts against the changelog. When licensing or the support range is unclear, list the items to be verified before deciding whether distribution is possible.

## Rationale and typical failure consequences

A development machine continuing to use old dependencies may mask clean-install conflicts; assuming scaffolding already configured import aliases makes imports fail wholesale in another project. A package used only to format dates may also bring in multiple sets of language resources, change time-zone handling, and increase distribution obligations.

## Positive example

```text
Dependency evaluation record (fill-in template; record each item when adding/upgrading; fill the trial line only if a candidate was actually tried — when keeping the existing dependency without a trial, say so instead of copying a passing comparison)
Need and gap: the existing amount column shows currency by language; the current formatter lacks offline exchange rates
Candidate and source: <package@version / official repository>; alternative: reuse the existing formatter
License: <license>; transitive-dependency licenses <list>; obligations when distributing with the artifact <conclusion>
Maintenance and security: latest release <date>, security-advisory response <record>, install scripts <present/absent and contents>
Impact: <n> new transitive dependencies, incremental bundle size <KB>, peer dependencies <range>, lockfile diff <link>
Trial (fill in only on the branch that introduces/upgrades it): zero, negative, and different-decimal-place comparisons pass; clean install with zero conflicts
Decision: keep the existing dependency. If an offline-rate need arises, evaluate the data source and license separately
Exit: rollback method and the recoverable known-good combination <notes>
```

## Negative example

```text
Need: add currency to the amount column
Action: bring in a whole UI library, upgrade the framework along the way, and re-resolve every subproject lockfile
Basis: the home page opens on this machine
```

## Exceptions and non-applicability

An independent tool experiment may first compare candidates in an isolated environment. Before it enters the real dependency tree, source, support, and licensing still need to be checked.

## Verification and coverage boundaries

Install from an empty install directory according to the target lock, check the newly added packages, peer dependencies, and static assets, then compare the development and production builds with the same set of boundary data. After simulating a rollback, re-run the entry points.

This repository's lockfile check can only verify the in-repository manifest; project trade-offs, maintenance status, and licensing need separate review.
