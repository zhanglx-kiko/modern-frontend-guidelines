## Requirements

Based on browser DOM security semantics and **OWASP industry security engineering references (INDUSTRY, not passed off as W3C/WHATWG open standards)**, this rule sets the following mandatory requirements:

1. **Render untrusted text through plain-text channels by default**:
   - Any text from user input, URL query parameters, route fragments, server interfaces, third-party integrations, or local storage must by default be treated as **untrusted data**;
   - Native DOM rendering must use `textContent`, `document.createTextNode()`, and explicit `document.createElement()` structured node assembly; in frameworks such as React, Vue, Angular, and Svelte, use default text interpolation and let the framework escape automatically.
2. **Do not write directly to dangerous HTML sinks without allowlist sanitization**:
   - Never write strings that have not undergone strict allowlist sanitization to `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, React `dangerouslySetInnerHTML`, Vue `v-html`, Svelte `{@html}`, or Angular `bypassSecurityTrustHtml` and its siblings `bypassSecurityTrustUrl`, `bypassSecurityTrustResourceUrl`, `bypassSecurityTrustScript`, and `bypassSecurityTrustStyle` (any call in this family needs equal review; do not check only the Html one);
   - Even if interface data "comes from our own backend", as long as it may contain user-submitted content, historically imported data, or third-party synced text, it likewise must not skip sanitization and be injected directly into HTML.
3. **Controlled rich text must use centralized DOM-level allowlist sanitization**:
   - When the business truly needs to render rich text, it must be cleaned through a single security-reviewed, continuously maintained DOM-parsing-level allowlist sanitizer; the sanitizer wrapper must register and expose for review its allowed tag set, attribute set, and URL protocol configuration (exposing only `sanitize(string): string` with invisible configuration does not count as compliant), and evaluate Trusted Types (`require-trusted-types-for 'script'`) as defense in depth; re-parsing sanitized output through `template.innerHTML` carries context-mismatch/mXSS surface, so retest in the final mounting context, and do not splice a result sanitized for one context into another context;
   - After steps that rewrite HTML, such as Markdown conversion, auto-linking, or highlighting, sanitize again for the final output position. Do not splice raw tags or uncontrolled attributes back in after sanitization. After a library or policy upgrade, retest allowed formatting and rejected items;
   - **Hand-written regex denylists are strictly prohibited** (for example, trying to delete specific tags or attributes with regex) as a substitute for a proper HTML sanitizer.
4. **Dynamic links and resource addresses must pass protocol allowlist validation**:
   - The dynamic-address inventory consistently covers `<a href>`, form `action`, `window.open` targets, `<img src>`, and other navigable/loadable attributes; review points and this rule share that scope. Before assignment, parse with `new URL(...)` and validate by context tier: navigable contexts (href/action/window.open) allow only registered `https:` (`http:` only for explicitly registered public off-site homepage scenarios, with the trade-off recorded) or strictly limited in-site relative paths, rejecting unregistered protocols such as `javascript:`/`data:` and addresses containing userinfo; resource-loading contexts (img src, etc.) additionally check source domains and mixed content. Restricted targets such as login return follow the FE-SEC-003 allowlist separately; do not use this rule's public-homepage criteria to allow intranet/return addresses through.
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

/**
 * Explicit protocol-allowlist validation: public off-site homepages in comments may use https:/http: (whether intranet addresses are allowed must be registered per deployment; reject intranet/loopback targets by default); login redirects are separately restricted per FE-SEC-003; reject unknown or untrusted protocols.
 */
export function normalizeSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.username || parsed.password || !ALLOWED_LINK_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Default plain-text channel: assemble the view with DOM node APIs and textContent; never write untrusted text into innerHTML.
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

export interface AllowlistHtmlSanitizer {
  sanitize(dirtyHtml: string): string;
}

/**
 * The single encapsulation entry for controlled rich text: inject a security-audited allowlist sanitizer, then mount the sanitized result into the container.
 */
export function renderSanitizedRichFragment(
  container: HTMLElement,
  untrustedRichHtml: string,
  sanitizer: AllowlistHtmlSanitizer
): void {
  const cleanHtml = sanitizer.sanitize(untrustedRichHtml);
  const template = document.createElement('template');
  template.innerHTML = cleanHtml;
  container.replaceChildren(template.content.cloneNode(true));
}
```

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

## Exceptions and non-applicability

- Only when the business explicitly needs to keep limited rich-text formatting (such as controlled help-center body text or announcement editor output) may controlled HTML be rendered through a centrally encapsulated, security-reviewed DOM-level allowlist sanitizer, with allowed tags, attributes, and safe protocols tightened at the same time.
- Static read-only fragments generated entirely at build time from reviewed source code in the repository, containing no runtime external input interpolation (such as built-in static icon templates), may be managed as static resources after review confirms no external data flows in.

## Verification and coverage boundaries

- **Static-check slice (`static`, `partial`)**: dangerous sinks are tripwired — `innerHTML`/`outerHTML` assignment, `insertAdjacentHTML`, `document.write`, and `dangerouslySetInnerHTML` are checked by selectors, and Vue template `v-html` by `vue/no-v-html`, with paired fixtures in `fixtures/lint/`. Sanitized use that is genuinely needed is registered as an exemption with a reasoned `eslint-disable`, matching this rule's per-exemption registration requirement.
- **Manual-review boundary (`manual`)**: whether the sanitizer configuration is right, dynamic link protocols, and sinks in Vue script blocks cannot be checked; combine security review and unit tests for the sanitizer wrapper and protocol allowlist to implement the defense.
- **Defense-in-depth boundary note**: client-side plain-text output and sanitization policy cannot replace server-side secure encoding, permission validation, and HTTP security header (such as CSP) governance.
