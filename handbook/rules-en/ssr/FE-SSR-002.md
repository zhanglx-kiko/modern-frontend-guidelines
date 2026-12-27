## Requirements

1. **Strictly distinguish App Router and Pages Router applicability**: this rule **applies only to Next.js App Router (`app/` directory)**; Next.js Pages Router (`pages/` directory) has no React Server Components or `'use client'` directive boundary, and this rule must not be mechanically applied to Pages Router.
2. **Keep Server Components by default and push `'use client'` down to the smallest interactive leaves**:
   - `layout.tsx`, `page.tsx`, and presentational components in App Router that do not depend on browser state/event listeners **must** default to Server Components, without delivering the component's own logic and pure server dependencies to the browser;
   - Only when a component truly needs client capabilities, declare `'use client'` on the first line of the minimal-granularity interactive leaf component file; triggers include but are not limited to `useState`/`useEffect`/`useRef`, Context consumption, event handlers, browser-only APIs, client-only third-party libraries, and client hooks such as `useSearchParams`; this list is not exhaustive;
   - **Do not** casually mark `'use client'` at the top of the root `layout.tsx` or a whole-page `page.tsx`, pulling the whole static render tree together with data-formatting libraries into the client bundle.
3. **Compose through slots rather than reverse-importing server components in client modules**:
   - A Client Component **must not** directly `import` a Server Component module (that import forces the imported module into the client graph or fails the build when it depends on server APIs);
   - When an interactive shell (such as a sidebar collapser, dialog, or Context Provider) needs to wrap server content, it must be assembled and passed in by the outer Server Component through `children` or named ReactNode props.
4. **Strictly guard Server -> Client cross-network-boundary Props and server-only modules**:
   - Props passed to a Client Component **must be serializable** (following the React Flight serialization boundary; do not pass class instances with methods, database connections, or closure callbacks); allowed exceptions: `children`/ReactNode slots (assembled and passed in by the server, not ordinary prop serialization) and Server Actions; whether types such as `Date`/`Map`/`Set` may be passed is checked against the official React Flight serializable list, not judged by JSON intuition;
   - Before passing a business entity across the boundary, **project to the minimal fields (DTO trimming) first**; never pass a complete database record (including `passwordHash`, internal `apiSecret`, risk-control flags, or non-public audit fields) wholesale to a Client Component;
   - Data modules accessing environment-variable secrets, databases, or internal authentication (such as `rules-repo`) should explicitly import `import 'server-only'` at the top, blocking accidental client-module imports at build time; do not put `server-only` in a page component as a token gesture.

## Rationale and typical failure consequences

In Next.js App Router, `'use client'` defines a **network and bundling module boundary**: once `'use client'` is declared at a high-level layout or whole-page top, that file and all child components and dependency libraries in its static `import` subtree are bundled, downloaded, and hydrated in the browser (server subtrees passed in through `children` slots are not included), causing client JS size to swell sharply and TBT/INP metrics to deteriorate.

More serious is the security risk: all props a Server Component passes to a Client Component are serialized into the page HTML / RSC Payload and delivered to the browser in plaintext. Even if the Client Component's JSX renders only `user.displayName`, as long as the parent passes the whole `dbUser` object down as a prop, the sensitive fields it carries are fully exposed in the network response source, constituting a serious information-leakage defect (related to `FE-SEC-002`).

## Positive example

```tsx
// app/rules/page.tsx — Server Component (no 'use client')
import { RuleFilterBar } from './rule-filter-bar';
import { getRuleRecordsFromDb } from '@/server/rules-repo';

export interface PublicRuleCardDto {
  readonly id: string;
  readonly title: string;
  readonly level: '强制' | '推荐' | '参考'; // level values kept verbatim: "mandatory" | "recommended" | "reference"
}

export default async function RulesPage() {
  const rawRecords = await getRuleRecordsFromDb();

  // Compliant 1: apply a minimal DTO projection before crossing the boundary, stripping internal audit fields and non-serializable instances
  const publicRules: readonly PublicRuleCardDto[] = rawRecords.map((record) => ({
    id: record.id,
    title: record.title,
    level: record.level
  }));

  return (
    <main>
      {/* UI text kept verbatim: 规则目录 "Rule catalog"; the paragraph below reads "N public rules in total (this paragraph is server-rendered only)" */}
      <h1>规则目录</h1>
      {/* Compliant 2: make only the interactive leaf a Client Component, keeping the server-rendered static explanation via the children slot */}
      <RuleFilterBar initialRules={publicRules}>
        <p>共收录 {publicRules.length} 条公开正式规则（本段仅在服务端渲染）。</p>
      </RuleFilterBar>
    </main>
  );
}
```

```tsx
// app/rules/rule-filter-bar.tsx — minimal interactive-leaf Client Component
'use client';

import { useState, type ReactNode } from 'react';
import type { PublicRuleCardDto } from './page';

interface RuleFilterBarProps {
  readonly initialRules: readonly PublicRuleCardDto[];
  readonly children: ReactNode;
}

export function RuleFilterBar({ initialRules, children }: RuleFilterBarProps) {
  const [keyword, setKeyword] = useState('');
  const matched = initialRules.filter((item) =>
    item.title.toLowerCase().includes(keyword.trim().toLowerCase())
  );

  return (
    <section>
      {/* aria-label below: 筛选规则 "Filter rules" */}
      <input
        type="search"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        aria-label="筛选规则"
      />
      {children}
      <ul>
        {matched.map((item) => (
          <li key={item.id}>
            {item.id} - {item.title}
          </li>
        ))}
      </ul>
    </section>
  );
}
```

## Negative example

```tsx
// Violation 1: blindly declaring 'use client' at the top of the whole page, giving up Server Components and dragging server-only dependencies into the client bundle
'use client';

import { useEffect, useState } from 'react';

export function BadWholePageClient() {
  const [rules, setRules] = useState<Array<{ id: string; title: string }>>([]);
  useEffect(() => {
    fetch('/api/rules')
      .then((res) => res.json())
      .then(setRules);
  }, []);
  return <pre>{JSON.stringify(rules)}</pre>;
}
```

```tsx
// Violation 2 (Server Component): passing a full database entity and non-serializable callbacks across the boundary
import { UserBadgeClient } from './user-badge-client';

interface DbUserRecord {
  id: string;
  displayName: string;
  passwordHash: string;
  internalAuditNote: string;
  formatAudit: () => string;
}

export function BadServerBoundary({ dbUser }: { dbUser: DbUserRecord }) {
  // passwordHash and internalAuditNote are serialized as plain text into the RSC payload, and the formatAudit function triggers a serialization error
  return <UserBadgeClient user={dbUser} onAudit={dbUser.formatAudit} />;
}
```

## Exceptions and non-applicability

- **Next.js Pages Router not applicable**: traditional Pages Router pages in the `pages/` directory have no React Server Components boundary or `'use client'` directive; their data isolation should be ensured by returning minimum serialized objects from `getServerSideProps`.
- **Global Client Context Provider**: a client state Provider wrapping the whole application must declare `'use client'`, but must receive the subtree passed in by the outer Server Layout through a `children` slot, avoiding turning downstream pages into client components.

## Verification and coverage boundaries

- **Current verification status (`manual-only`)**: this repository verifies Server/Client Component boundaries and initial SSR HTML in the isolated sample `examples/react-next/` (Next.js `16.5.2` + React `19.3.1` App Router) through `typecheck`, unit tests, production build, and `scripts/verify-examples.mjs`; at the whole-repository rule level, manual code review and build/payload verification remain the basis.
- **Downstream engineering supplements and coverage boundaries**: downstream Next.js 16 App Router projects should enable the `server-only` package to intercept accidental imports at build time, monitor First Load JS size regressions per route in CI, and directly inspect HTML and RSC Payload in the browser Network panel during integration and security review, confirming zero sensitive-field leakage; static type checking itself will not stop passing "legally existing but sensitive internal fields" to a Client Component, so explicit DTO types and manual review are the gate.
