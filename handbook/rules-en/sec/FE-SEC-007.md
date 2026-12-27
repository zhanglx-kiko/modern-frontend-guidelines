## Requirements

Picture an existing site getting its first CSP, or an old policy being tightened. Enforce it cold and you may block your own scripts, fonts, API calls, and third-party widgets in one go — and you'll find out from user complaints. Rehearse first, then enforce, in four steps.

1. **Start in report-only mode, and make sure reports actually go somewhere.** Send the candidate policy as `Content-Security-Policy-Report-Only` and declare where violations should be posted: define an endpoint name in the `Reporting-Endpoints` header and reference it with `report-to <name>` in the policy. During the transition you can also keep the deprecated `report-uri <URL>` for browsers that don't support `report-to` yet; browsers that do support `report-to` ignore `report-uri`, and the two produce different payload formats, so your collector has to parse both. A report-only policy with no reporting directive does nothing at all — it neither blocks nor reports. The report-only header can't be delivered in a `<meta>` element, and the `sandbox` directive is ignored in report-only mode (it doesn't even produce reports), so you can't rehearse sandboxing that way; `frame-ancestors` only reports during observation and starts actually blocking embedding on switch day, so both need separate handling at the switch (step 3). Govern the report endpoint itself, too: rate-limit it against flooding, redact `documentURL`/`blockedURL` — which can carry sensitive query strings — per `FE-SEC-009` with a retention limit, and never auto-allowlist anything based on reports. Report-only mode protects nothing; don't tell anyone the site is "protected by CSP" while you're still only watching.
2. **Judge the observation period by coverage, not by days on a calendar.** It has to cover the main page templates, the signed-in flows, and the low-traffic paths that still matter — payment, password reset, file upload. If natural traffic won't get you there on a quiet site, fill the gaps with automated crawls or manual walkthroughs. Sort every report into a bucket and act accordingly: your own resource missing from the policy means fix the code or add the narrowest source that covers it; a legitimate third-party dependency gets the smallest directive that works, after the review in FE-SEC-006; noise from browser extensions and injected tooling gets logged and filtered, never allowlisted. **Never silence reports by adding `'unsafe-inline'`, `'unsafe-eval'`, or `*`** — that turns the policy into decoration. A report that smells like a real injection (a script from a domain nobody recognizes, a strange `blockedURL`) is a security incident, not something to revisit after the observation period.
3. **When you enforce, change the header name, not the policy.** Once the observation holds up, move the exact same string from `Content-Security-Policy-Report-Only` to `Content-Security-Policy`, keep the reporting directives in place, and keep collecting violations (the `disposition` field flips from `report` to `enforce`, which tells the phases apart). Have the rollback ready and rehearsed before you switch: one release should be enough to fall back to report-only or to the previous enforced policy. Don't sneak directive changes into the same release as the switch — if something breaks, you won't know whether enforcement itself or the new directive did it. The exception is directives observation cannot rehearse: a policy containing `sandbox` must not go fully live by header rename alone — the sandbox restrictions were ignored throughout observation and act on the page for the first time on switch day, so verify their effect on previews and plugins under enforcement in staging first, or switch in stages (enforce the version without `sandbox`, then add `sandbox` in its own round). The same goes for `frame-ancestors`: confirm the list of legitimate embedders before switching.
4. **Tighten in later rounds of report-only.** Leave the enforced policy alone and send the stricter candidate — dropping a CDN origin, say, or moving to nonce plus `'strict-dynamic'` — as a report-only header alongside it, then repeat steps 2 and 3. Browsers evaluate each policy independently: the enforced one blocks, the report-only one just reports. That's exactly what makes gradual tightening workable. If you use nonces, generate a fresh random one per response and never reuse it; a nonce baked into the template is no nonce at all.

## Rationale and typical failure consequences

Enforce an unrehearsed policy and the usual story is a login page that won't load its scripts or a payment widget rendered blank, with the team locating the damage from support tickets. The quick fix — loosening the policy to `'unsafe-inline' *` — leaves CSP in place on paper and nowhere else. The opposite failure is just as common: report-only goes up with no endpoint, or with an endpoint nobody reads, and months later the "observation period" ends and enforcement breaks exactly what it would have broken on day one. Allowlisting extension noise is quieter but worse in its own way: you're writing attack surface into the policy by hand.

## Positive example

A site serving mostly its own assets sends the candidate policy in report-only mode, endpoint declared on the same response:

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy-Report-Only: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

After the observation covers the main templates and signed-in flows and every violation has been triaged, the same string moves to the enforcing header, reporting kept on:

```http
Reporting-Endpoints: csp="https://example.com/csp-reports"
Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; report-to csp; report-uri https://example.com/csp-reports
```

If images, fonts, or API calls come from other origins, add the narrowest source the reports justify during observation (for example `img-src 'self' https://cdn.example.com`) instead of preemptively opening things up to `https:` or `*`. Set expectations for report volume, too: `base-uri 'none'` breaks legitimate `<base>` elements, and `default-src 'self'` reports inline scripts/styles and `data:` images one by one — triage those during observation instead of loosening the policy in a panic.

## Negative example

```html
<!-- Report-only in a meta element does nothing: no blocking, no reports,
     while the team thinks it is monitoring -->
<meta http-equiv="Content-Security-Policy-Report-Only" content="default-src 'self'" />
```

```http
# Enforced without a trial run, then loosened with unsafe-inline and a wildcard source to silence violations.
# This policy defends nothing.
Content-Security-Policy: default-src * 'unsafe-inline' 'unsafe-eval'
```

## Exceptions and non-applicability

If an injection attack is being actively exploited, skip the full observation and enforce immediately to stop the bleeding — but turn reporting on at the same time, keep a rollback ready, and do the triage and tightening afterwards. Static hosting where you can't control response headers forces you into `<meta>` delivery: `frame-ancestors`, `report-uri`, `sandbox`, and report-only mode are all ignored there (`report-to` does work in meta, but the endpoint it references must be declared by a `Reporting-Endpoints` response header, so without header control the reports still have nowhere to go), and that reduced coverage must be stated plainly rather than presented as equivalent. A brand-new site whose resource origins are fully under your control and which has been walked through end to end under enforcement in staging can shorten the production observation — reporting should still stay on.

## Verification and coverage boundaries

Check the HTML response headers across templates in staging or production, confirm the reporting endpoint is HTTPS and receives a deliberately triggered test violation (load an image the policy would block), and match the triage log against policy changes to make sure no noise got allowlisted. After enforcing, walk the sign-in, submission, and third-party widget flows, and actually perform one rollback.

This repository has no production site or report collector, so report delivery rates, browser differences, and the effect of switching have to be verified in the target application. Browser support for `report-to` was not tested here; the compatibility picture follows MDN as of the verification date.
