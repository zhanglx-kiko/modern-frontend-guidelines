## Requirements

Before exposing a download link, check against the API contract the status code, response type, complete body read, and necessary content constraints. For error pages, error JSON, unauthorized access, or an unexpectedly empty file, provide a recovery entry point. While a generation task is unfinished, show progress or the task ID. Once the file is in hand, you may say it is ready to download; do not show "saved to disk" merely because a click was triggered.

When exposing temporary data with `URL.createObjectURL`, designate a single owner. Keep the URL valid while the link is still usable or a preview still depends on it; on replacement, close, or unmount, remove the link and revoke the old URL. Do not reclaim by a guessed delay. If multiple requests are allowed, block late results per `FE-ASYNC-001`. Unreviewed content must not be previewed directly as a same-origin active document.

## Rationale and typical failure consequences

A gateway redirects an expired session to the sign-in page, finally returning `200 text/html`. Downloading unconditionally saves the sign-in page as the report. Another failure is revoking the URL right after generating the link, so the file is already unreadable when the user clicks.

## Positive example

The example shows an authorized small plain-text report. The server limits size, and the contract is `200 text/plain` with non-empty bytes. The caller calls `clear()` first when starting a new query and uses the request layer to control timeout, redirects, and cancellation. Only the latest request's response is passed to `show`; on failure an error is shown, and on unmount `clear()` is called. Replacement strategy: in this example `show` calls `clear()` first, then validates, so on validation failure the old entry point has already been withdrawn; if the product requires keeping the old entry point, validate the new response before replacing, and state this in the contract. When the contract requires checking the `Content-Disposition` file name and checksum, validate those too before publishing the entry point. This example provides no general preview capability.

```html
<!-- Link text kept verbatim: "Download report" -->
<a id="report" download="report.txt" hidden>下载报表</a>
```

```js
function bindReport(link) {
  let current = null;
  let revision = 0;
  function clear() {
    revision += 1;
    link.hidden = true;
    link.removeAttribute('href');
    if (current !== null) URL.revokeObjectURL(current);
    current = null;
  }
  async function show(response) {
    clear();
    const mine = revision;
    const type = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase();
    if (response.status !== 200 || type !== 'text/plain') {
      throw new Error('报表响应不符合约定'); // kept verbatim: "Report response does not match the contract"
    }
    const file = await response.blob();
    if (mine !== revision) return false;
    if (!file.size) throw new Error('报表内容为空'); // kept verbatim: "Report is empty"
    current = URL.createObjectURL(file);
    link.href = current;
    link.hidden = false;
    return true;
  }
  return { show, clear };
}
```

## Negative example

The example below hands the error page to the user on the same link, and after the link is withdrawn the object URL can still be read again.

```js
function bindReport(link) {
  return {
    async show(response) {
      link.href = URL.createObjectURL(await response.blob());
      link.hidden = false;
      return true;
    },
    clear() {
      link.hidden = true;
      link.removeAttribute('href');
    }
  };
}
```

## Exceptions and non-applicability

For large files, prefer an authorized direct link or streaming delivery, avoiding reading the whole object into browser memory. Endpoints supporting zero-byte files, range responses, or checksums must be judged by their own contracts. Media type is only a filter condition, not proof of content safety.

## Verification and coverage boundaries

`tests/e2e/business-examples.spec.ts` extracts the code from this rule, reads the actual downloaded bytes in Chromium, and after replacement and cleanup, accessing the old URL again should fail. By contrast, the negative example can download the sign-in page, and the URL remains readable after cleanup. The product additionally verifies permission changes, stream interruption, preview isolation, and large-file memory usage.
