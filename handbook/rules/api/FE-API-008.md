---
id: FE-API-008
titleZh: 交付下载前核对响应，移除入口时回收对象 URL
titleEn: Validate the file response and release temporary download URLs
summaryEn: Reject error documents before creating a download link. Keep the URL alive while the user can use it and revoke it on replacement or disposal.
level: 强制
chapter: '12'
domain: API
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - javascript
    - html
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 小型报表下载、二进制响应和浏览器内的临时 Blob 链接
sources:
  - key: whatwg-fetch-standard
    basis: Fetch 的 Response 暴露状态和响应头，读取 blob() 是单独的异步步骤。
    boundary: 接口允许的状态、媒体类型与文件内容由项目定义。
  - key: w3c-file-api-blob-url
    basis: File API 草案规定对象 URL 的映射和撤销，撤销后新的解引用应按网络错误处理。
    boundary: 草案不提供文件已落盘的确认。资源由谁持有、何时替换由应用定义。
  - key: whatwg-html-download
    basis: HTML 的 download 属性表达下载意图，并可给出建议文件名。
    boundary: 浏览器仍可调整文件名或阻止下载。不能从链接点击推断用户已保存。
  - key: lx-engineering-policy
    basis: 仅发布核对过的文件入口，随所有者更新和退出对称回收。
    boundary: 预览支持的格式、体积限制和安全隔离需要额外的业务策略。
verification:
  methods:
    - browser
    - manual
  coverage: partial
  coverageSummary: Chromium 执行正文正反例，核对协议异常、真实下载内容、替换和清理后的对象 URL。生产权限与大文件传输另验。
  checkers: []
  fixtures: []
  tests:
    - tests/e2e/business-examples.spec.ts
  manualReviewPoints:
    - 文件流、错误页与告知用户的状态是否一致？
    - 预览、下载共享同一地址时，是否确认最后一个消费者已释放？
exceptions:
  allowed: true
  summary: 直链或大文件流可以不经过对象 URL。
  conditions:
    - 服务端直接返回附件时在服务端控制响应状态、授权与文件名。
  approvalAndVerification: 按实际交付路径验证失败提示、内容、权限和中断恢复。
relatedRules:
  - FE-API-001
  - FE-SEC-005
  - FE-PERF-003
  - FE-ASYNC-001
keywords:
  zh:
    - 文件下载
    - 下载失败
    - 导出报表
    - 对象URL
    - 资源释放
    - 文件预览
    - 下载后内存增长
    - 下载后内存
    - 重复下载
    - 下载链接失效
  en:
    - file download
    - export report
    - blob URL
    - revokeObjectURL
    - file preview
---

## 正文规定

发布下载入口前，按接口核对状态码、响应类型、完整读体和必要的内容约束。对错误页、错误 JSON、未获授权或意外空文件，给出恢复入口。生成任务尚未完成时显示进度或任务号。拿到文件可提示“可下载”，禁止只因触发点击就显示“已保存到磁盘”。

用 `URL.createObjectURL` 暴露临时数据时，指定唯一持有者。链接仍可用或预览仍依赖该地址时保持地址有效，替换、关闭或卸载时撤下入口并撤销旧地址。不要靠猜测的延时回收。若允许多次请求，按 `FE-ASYNC-001` 拦住迟到结果。未经审核的内容不得直接作为同源活动文档预览。

## 原因与典型错误后果

网关把过期会话重定向到登录页，最终返回 `200 text/html`。无条件下载就会把登录页保存成报表。另一种故障是刚生成链接就撤销地址，用户点击时文件已经不可读。

## 正例

示例展示已授权的小型纯文本报表。服务端限制体积，契约为 `200 text/plain` 且字节非空。调用方在发起新查询时先 `clear()`，用请求层控制超时、重定向和取消。只将当代响应传入 `show`，失败时显示错误，卸载时调用 `clear()`。替换策略：本例 `show` 先 `clear()` 再校验，校验失败时旧入口已被撤下；若产品要求保留旧入口，须先校验新响应再替换，并在契约中写明。按契约需要核对 `Content-Disposition` 文件名与校验和时，在发布入口前一并校验。此例不提供通用预览能力。

```html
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
      throw new Error('报表响应不符合约定');
    }
    const file = await response.blob();
    if (mine !== revision) return false;
    if (!file.size) throw new Error('报表内容为空');
    current = URL.createObjectURL(file);
    link.href = current;
    link.hidden = false;
    return true;
  }
  return { show, clear };
}
```

## 反例

下例在相同的链接上把错误页也交给用户，链接撤下后对象 URL 仍能重新读取。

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

## 例外与不适用条件

大文件优先采用已授权的直链或流式交付，避免将整个对象读入浏览器内存。支持零字节文件、分段响应或校验和的端点须按各自契约判定。媒体类型只是筛选条件，不是内容安全证明。

## 检查方式与覆盖边界

`tests/e2e/business-examples.spec.ts` 从本条提取代码，在 Chromium 中读取实际下载字节，替换和清理后再次访问旧地址应失败。对照反例能下载登录页，清理后地址仍可读取。产品另验权限变化、流中断、预览隔离及大文件内存占用。
