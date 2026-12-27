## Requirements

Record the execution command, the mode, whether variables come from the build or the runtime environment, and their consumers. Parse booleans, numbers, and enums; when a required value is missing or invalid, fail explicitly. Switching the server environment does not rewrite client constants that have already been inlined. When the same bundle is deployed across environments, check the runtime public configuration's loading order, caching, and version.

List pages, chunks, static assets, and Source Maps separately according to the distribution strategy. A private map corresponds to the actual build identifier and stays in a controlled symbolication channel; check the public manifest, old caches, and direct-access results. Do not rely on removing the reference comment to keep a map secret; also check whether the map's `sourcesContent` carries original source text not approved for distribution.

## Rationale and typical failure consequences

The string `false` is truthy in a condition. A payment entry point that appears closed in the test environment may be unexpectedly enabled in the production bundle. A map file with its reference hidden may also become public when the whole directory is copied.

## Positive example

```ts
// The flag in this example is required: missing or invalid means failure. Optional flags need their own explicit-default branch; do not reuse this function as a silent fallback for them.
function parseFeature(value: string | undefined): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error('Invalid public feature setting');
}
// The release job separately checks the public directory against the controlled mapping list
```

## Negative example

```ts
const enabled = Boolean('false');
// sourcemap: 'hidden' is set, yet the whole output directory is published as public assets
```

## Exceptions and non-applicability

An open-source project may explicitly permit publishing maps. Even if the source is open, re-check whether it carries private paths, configuration, or source not approved for distribution.

## Verification and coverage boundaries

Build three variants — missing value, misspelled value, and explicit false — and check the actual entry point in each. Serve files according to the manifest from an isolated static site, verify that the private map is not delivered, and at the same time symbolicate one test stack trace with the matching build.

You need the actual target pipeline and static hosting in hand for this; type checking cannot verify CDN or map access permissions.
