---
id: FE-API-007
titleZh: 上传按文件跟踪，区分传输、处理与可用
titleEn: Track uploads through transfer, processing and availability
summaryEn: Give each upload an identity independent of its filename. Wait for server acceptance, handle cancellation and verify that the final object can actually be used.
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
    - html
    - javascript
    - typescript
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 多附件编辑、同名重传、分片合并和异步扫描
sources:
  - key: whatwg-fetch-standard
    basis: Fetch 的 BodyInit 提取算法为 FormData 生成 multipart 边界并给出对应媒体类型。
    boundary: 浏览器编码表单不证明服务端已保存、完成扫描或允许下载。
  - key: rfc-9110-http-semantics
    basis: 202 表示请求已获接受，后续处理仍可能失败。
    boundary: 服务端回传的任务和文件状态按业务契约定义。
  - key: lx-engineering-policy
    basis: 文件身份、取消范围、上传代次与最终可用性分别核对。
    boundary: 分片大小、清理时限及断点恢复均由具体上传协议决定。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 需在授权的隔离文件服务核对上传对象、临时分片、关联状态和访问控制。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 同名文件并行或取消重传时，旧响应是否串到新行？
    - 业务保存是否只关联满足契约的文件标识？
exceptions:
  allowed: true
  summary: 直传、流式和分片协议按服务端约定构造请求。
  conditions:
    - 预签名原始字节上传按签名要求设置请求头，不套用 multipart。
  approvalAndVerification: 检查实际发包、失效链接、任务查询及孤立文件回收方案。
relatedRules:
  - FE-API-006
  - FE-API-002
  - FE-SEC-005
  - FE-ASYNC-001
keywords:
  zh:
    - 文件上传
    - 分片上传
    - 上传失败
    - 上传进度
    - 附件
    - 取消上传
  en:
    - file upload
    - multipart boundary
    - attachment
    - upload cancellation
    - resumable upload
---

## 正文规定

为每个待传文件分配本地项标识和当前尝试标识。展示排队、传输、服务端处理和可用状态。传输进度实现手段须写明：`fetch` 上传进度支持有限，需要真实进度时用 `XMLHttpRequest` 的 upload progress 或流式请求体（并探测支持）；不支持时降级为不确定进度指示，不得伪造百分比。失败分清可修正、可续传与需核实。禁止用文件名作为唯一键，也不能把读完本地文件或发送进度到达 100% 当成已可用。

- 对浏览器原生 `FormData` 直交 `fetch` 的请求，让浏览器生成包含边界的 `Content-Type`。复用 JSON 请求封装时检查它没有强制写入默认 JSON 请求头。
- 仅凭 `202` 或已收齐分片不能确认入库。保存任务号，按截止时间、退避和取消约定查询，直到取得匹配的文件标识与可用状态。提交业务表单时重新核对附件归属。
- 移除或重传只使对应尝试失效。中止本地等待后核实远端是否仍在处理，按协议取消任务或回收未关联文件。文件内容和授权检查见 `FE-SEC-005`。

## 原因与典型错误后果

用户连续选择两个同名发票，第一份扫描较慢。按名称写回会覆盖第二份。用户随后删除第一份时，真实关联与页面显示可能已经相反。

## 正例

```js
// upload 在请求层处理截止时间、状态与回执校验，返回受理中或已可用的对象。
const data = new FormData();
data.append('attachment', file, file.name);
let receipt;
try {
  receipt = await upload(data, attempt.signal);
} catch (error) {
  // 超时/断连但服务端可能已受理：结果未确认，凭任务号/尝试标识核实，不得直接判失败或盲目重传
  // 对账本身失败也不能掩盖原始错误：吞掉对账异常、保留未确认状态，等下次核实
  try {
    if (attempts.get(rowId) === attempt) {
      showUncertain(rowId, attempt.id);
      await reconcileUploadByAttempt(attempt.id);
    } else {
      // 已被新尝试取代：远端可能留有孤立对象，同样要核实回收，不能无人过问
      await reconcileDetachedAttempt(attempt.id);
    }
  } catch {
    // 对账未完成不改变未确认结论，原始错误照常抛出
  }
  throw error;
}
if (attempts.get(rowId) === attempt) {
  showReceipt(rowId, receipt);
} else {
  // 交给任务管理器核实孤立对象，不能把旧文件重新塞回表单。
  await reconcileDetachedUpload(receipt);
}
```

## 反例

```js
const body = new FormData();
body.append('attachment', file);
await fetch('/attachments', {
  method: 'POST',
  headers: { 'Content-Type': 'multipart/form-data' }, // 缺少实际 boundary
  body
});
rows[file.name].state = 'ready'; // HTTP 失败或仍待扫描也显示成功
```

## 例外与不适用条件

预签名直传可能要求指定媒体类型和原始字节。允许提交“待扫描”附件的产品应在后续流程阻止把它当成可用文件，并提供处理失败后的替换入口。

## 检查方式与覆盖边界

并行上传不同内容的同名文件，中途撤销一项并重选。让旧回执最后到达，另一项由受理转为扫描失败。检查每项状态、业务保存载荷、服务端实际关联及未引用对象回收。只测文件选择框不足以确认上传成功。
