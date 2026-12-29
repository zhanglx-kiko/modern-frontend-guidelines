## Requirements

Based on browser DOM security semantics and **OWASP industry security engineering references (INDUSTRY, not passed off as W3C/WHATWG open standards)**, this rule sets the following mandatory requirements:

1. **Render untrusted text through plain-text channels by default**:
   - Any text from user input, URL query parameters, route fragments, server interfaces, third-party integrations, or local storage must by default be treated as **untrusted data**;
   - Native DOM rendering must use `textContent`, `document.createTextNode()`, and explicit `document.createElement()` structured node assembly; in frameworks such as React, Vue, Angular, and Svelte, use default text interpolation and let the framework escape automatically.
2. **Do not write directly to dangerous HTML sinks without allowlist sanitization**:
   - Never write strings that have not undergone strict allowlist sanitization to `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, React `dangerouslySetInnerHTML`, Vue `v-html`, Svelte `{@html}`, or Angular `bypassSecurityTrustHtml` and its siblings `bypassSecurityTrustUrl`, `bypassSecurityTrustResourceUrl`, `bypassSecurityTrustScript`, and `bypassSecurityTrustStyle` (any call in this family needs equal review; do not check only the Html one);
   - Even if API data "comes from our own backend", as long as it may contain user-submitted content, historically imported data, or third-party synced text, it likewise must not skip sanitization and be injected directly into HTML.
3. **Controlled rich text must use centralized DOM-level allowlist sanitization**:
   - When the business truly needs to render rich text, it must be cleaned through a single security-reviewed, continuously maintained DOM-parsing-level allowlist sanitizer; the sanitizer wrapper must register and expose for review its allowed tag set, attribute set, and URL protocol configuration (exposing only `sanitize(string): string` with invisible configuration does not count as compliant), and evaluate Trusted Types (`require-trusted-types-for 'script'`) as defense in depth (the test: once enabled, sanitized output must reach the sink as `TrustedHTML` produced by a registered Trusted Types policy, because the browser will block plain-string assignment; until then, at least keep the sink inventory and the sanitizer wrapper in one-to-one correspondence so enabling it stays feasible); re-parsing sanitized output through `template.innerHTML` carries context-mismatch/mXSS surface, so retest in the final mounting context, and do not splice a result sanitized for one context into another context;
   - After steps that rewrite HTML, such as Markdown conversion, auto-linking, or highlighting, sanitize again for the final output position. Do not splice raw tags or uncontrolled attributes back in after sanitization. After a library or policy upgrade, retest allowed formatting and rejected items;
   - **Hand-written regex denylists are strictly prohibited** (for example, trying to delete specific tags or attributes with regex) as a substitute for a proper HTML sanitizer.
4. **Dynamic links and resource addresses must pass protocol allowlist validation**:
   - The dynamic-address inventory consistently covers `<a href>`, form `action`, `window.open` targets, `<img src>`, and other navigable/loadable attributes; review points and this rule share that scope. Before assignment, parse with `new URL(...)` and validate by context tier: navigable contexts (href/action/window.open) allow only registered `https:` (`http:` only for explicitly registered public off-site homepage scenarios, with the trade-off recorded) or strictly limited same-site relative paths, rejecting unregistered protocols such as `javascript:`/`data:` and addresses containing userinfo; resource-loading contexts (img src, etc.) additionally check source domains and mixed content. Restricted targets such as login return follow the FE-SEC-003 allowlist separately; do not use this rule's public-homepage criteria to allow intranet/return addresses through.
5. **Form defense in depth with server governance and security response headers**:
   - Front-end output encoding and sanitization are a key client-side line of defense and should still be deployed together with server-side validation, minimized sensitive-credential exposure (such as `HttpOnly` session Cookies), and Content Security Policy (CSP).

## Rationale and typical failure consequences

When an application hands untrusted text directly to the browser HTML parser, the boundary between data and executable markup is completely broken, causing cross-site scripting (XSS) vulnerabilities. OWASP industry security references point out that once an attacker can inject executable code into a victim's browser context through an unescaped output point, they may steal front-end-readable session state, forge sensitive write requests as the user, or tamper with key business display on the page.

Common faulty implementations include:

- To bold a keyword in a prompt, casually splicing the whole copy from an interface or search box into a template string and assigning it to `element.innerHTML`;
- In a React/Vue/Svelte card, directly stuffing external Markdown conversion output or an interface description field into `dangerouslySetInnerHTML`, `v-html`, or `{@html}`, mistakenly believing "Markdown-rendered means naturally safe";
- Trying to filter dangerous tags with a few lines of regex replacement, only to be easily bypassed by mixed case, nested entity encoding, or non-standard attributes;
- Not validating the URL protocol of an external personal-homepage link and writing it directly to `<a href>`, so a click triggers unexpected protocol execution.

## Positive example

```ts
export interface CommentItem {
  authorName: string;
  bodyText: string;
  homepageUrl?: string;
}

const ALLOWED_LINK_PROTOCOLS = new Set(['https:', 'http:']);

// Reject non-public targets (private, loopback, link-local) by default. This looks only at the literal hostname:
// a public name resolving to a private address (DNS rebinding) is invisible to the client; if the server will fetch the address, it must re-validate after resolution.
function isNonPublicHost(hostname: string): boolean {
  const host = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, '')
    .replace(/\.+$/, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    const c = Number(ipv4[3]);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10 carrier-grade NAT shared space
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
      (a === 203 && b === 0 && c === 113) ||
      a >= 224
    );
  }
  if (host.includes(':')) {
    // IPv6 literal (URL parsing has normalized it, e.g. ::ffff:127.0.0.1 becomes ::ffff:7f00:1)
    if (host === '::' || host === '::1' || host.startsWith('2001:db8:') || host === '2001:db8::') {
      return true;
    }
    // For forms embedding an IPv4 address, extract the embedded address and judge that: v4-mapped
    // ::ffff:a.b.c.d, v4-compatible ::a.b.c.d (normalized, e.g. ::7f00:1), NAT64
    // 64:ff9b::/96 and 64:ff9b:1::/48, and 6to4 2002::/16 (embedded in groups 2-3)
    const embedded =
      host.match(/^::(?:ffff:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/) ??
      host.match(/^64:ff9b:.*:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (embedded) {
      const hi = parseInt(embedded[1] ?? '0', 16);
      const lo = parseInt(embedded[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    if (host.startsWith('64:ff9b:')) return true; // with only one group left, the embedded address must be in 0.x.x.x
    const sixToFour = host.match(/^2002:([0-9a-f]{1,4}):([0-9a-f]{1,4})(?::|$)/);
    if (sixToFour) {
      const hi = parseInt(sixToFour[1] ?? '0', 16);
      const lo = parseInt(sixToFour[2] ?? '0', 16);
      return isNonPublicHost(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
    }
    const first = parseInt(host.split(':')[0] || '0', 16);
    return (
      (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00
    );
  }
  // A dotless single-label name (e.g. http://intranet/) only resolves via intranet DNS;
  // treat it as non-public in the public-homepage context
  return !host.includes('.');
}

/**
 * Explicit protocol-allowlist check: a commenter's public external homepage may use https:/http:,
 * but non-public targets (private/loopback and the like) are rejected by default (a deployment that
 * truly needs intranet homepages must register that separately and change the check accordingly; never just
 * delete the check and allow everything). Login redirects are separately restricted per FE-SEC-003;
 * unknown or untrusted protocols and addresses containing userinfo are rejected.
 */
export function normalizeSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.username ||
      parsed.password ||
      !ALLOWED_LINK_PROTOCOLS.has(parsed.protocol) ||
      isNonPublicHost(parsed.hostname)
    ) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Plain text by default: build the view with DOM node APIs and textContent; never write untrusted text into innerHTML.
 */
export function renderCommentCard(item: CommentItem): HTMLElement {
  const article = document.createElement('article');
  article.className = 'comment-card';

  const authorEl = document.createElement('strong');
  authorEl.textContent = item.authorName;

  const bodyEl = document.createElement('p');
  bodyEl.textContent = item.bodyText;

  article.append(authorEl, bodyEl);

  if (typeof item.homepageUrl === 'string' && item.homepageUrl.trim().length > 0) {
    const safeHref = normalizeSafeExternalUrl(item.homepageUrl);
    if (safeHref !== null) {
      const link = document.createElement('a');
      link.href = safeHref;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '访问作者主页';
      article.append(link);
    }
  }

  return article;
}

export interface AllowlistSanitizerConfig {
  readonly allowedTags: readonly string[];
  readonly allowedAttributes: Readonly<Record<string, readonly string[]>>;
  readonly allowedProtocols: readonly string[];
}

/**
 * The sanitizer configuration is registered and reviewed together with the wrapper: changing it
 * needs a security review and retesting of the rejection samples (non-allowlisted tags, inline
 * event attributes, dangerous protocols). Exposing only sanitize(string) while keeping the
 * configuration out of sight is not compliant.
 */
export const RICH_TEXT_SANITIZER_CONFIG: AllowlistSanitizerConfig = {
  allowedTags: ['p', 'strong', 'em', 'ul', 'ol', 'li', 'a', 'code', 'pre', 'blockquote'],
  allowedAttributes: { a: ['href', 'title'] },
  // Rich-text links may include mailto:; comment homepage links go through
  // normalizeSafeExternalUrl, which does not allow it
  allowedProtocols: ['https:', 'http:', 'mailto:']
};

export interface AllowlistHtmlSanitizer {
  readonly config: AllowlistSanitizerConfig;
  sanitize(dirtyHtml: string): string;
}

/**
 * The sole entry point for controlled rich text: the injected sanitizer must be built by
 * the central module from RICH_TEXT_SANITIZER_CONFIG using an audited DOM-level sanitizer library;
 * if the configuration is not the registered one, refuse to render, so a caller cannot quietly
 * swap in a looser configuration and bypass review.
 */
export function renderSanitizedRichFragment(
  container: HTMLElement,
  untrustedRichHtml: string,
  sanitizer: AllowlistHtmlSanitizer
): void {
  if (sanitizer.config !== RICH_TEXT_SANITIZER_CONFIG) {
    throw new Error('未登记的净化配置');
  }
  const cleanHtml = sanitizer.sanitize(untrustedRichHtml);
  // Re-parsing through template only suits ordinary flow-content contexts: if the mount point is
  // a different context such as title/textarea/svg/math, do not reuse this result; sanitize again
  // for the final context and retest (the mXSS risk). When the sanitizer can return DOM nodes
  // or TrustedHTML directly, prefer that and skip string re-parsing.
  const template = document.createElement('template');
  template.innerHTML = cleanHtml;
  container.replaceChildren(template.content.cloneNode(true));
}
```

The link reads 访问作者主页 (visit the author’s homepage). The error flags an unregistered sanitizer configuration.

## Negative example

```ts
interface UnsafeCommentItem {
  authorName: string;
  bodyHtml: string;
  homepageUrl: string;
}

// Violation 1: concatenating untrusted user/API text directly into an HTML string and writing it to innerHTML (likewise, never write directly to dangerouslySetInnerHTML / v-html / {@html})
export function renderUnsafeComment(container: HTMLElement, item: UnsafeCommentItem): void {
  container.innerHTML =
    `<article>` +
    `<strong>${item.authorName}</strong>` +
    `<p>${item.bodyHtml}</p>` +
    `<a href="${item.homepageUrl}">访问作者主页</a>` +
    `</article>`;
}

// Violation 2: relying on a fragile regex blocklist as a "sanitizer" while still writing directly to an HTML injection point
export function renderWithBrokenRegexFilter(container: HTMLElement, rawHtml: string): void {
  const superficiallyStripped = rawHtml.replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
  container.innerHTML = superficiallyStripped;
}
```

访问作者主页 means “Visit the author’s homepage.”

## Exceptions and non-applicability

- Only when the business explicitly needs to keep limited rich-text formatting (such as controlled help-center body text or announcement editor output) may controlled HTML be rendered through a single shared, security-reviewed DOM-level allowlist sanitizer, with allowed tags, attributes, and safe protocols tightened at the same time.
- Static read-only fragments generated entirely at build time from reviewed source code in the repository, containing no runtime external input interpolation (such as built-in static icon templates), may be managed as static resources after review confirms no external data flows in.

## Verification and coverage boundaries

- **Static-check slice (`static`, `partial`)**: dangerous sinks are tripwired — `innerHTML`/`outerHTML` assignment, `insertAdjacentHTML`, `document.write`, and `dangerouslySetInnerHTML` are checked by selectors; Vue template `v-html` is checked by `vue/no-v-html`; and injection sinks in Vue script blocks are covered by the shared `sliceRules`. The `javascript:` literal `href` selector and `svelte/no-at-html-tags` also check their respective JSX and Svelte slices. The eval family is checked by `no-eval`, `no-implied-eval`, and `no-new-func` (disabled in test blocks). Paired fixtures are in `fixtures/lint/`. Sanitized use that is genuinely needed is registered as an exemption with a reasoned `eslint-disable`, matching this rule's per-exemption registration requirement.
- **Manual-review boundary (`manual`)**: whether the sanitizer configuration is right, dynamically assembled link protocols, and assignments such as `location.href = 'javascript:...'` cannot be checked; combine security review and unit tests for the sanitizer wrapper and protocol allowlist to implement the defense.
- **Defense-in-depth boundary note**: client-side plain-text output and sanitization policy cannot replace server-side secure encoding, permission validation, and HTTP security header (such as CSP) governance.
