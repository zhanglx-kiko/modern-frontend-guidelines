---
id: FE-SEC-005
titleZh: 对文件接收、读取和预览分别设防
titleEn: Authorize file access and isolate previews
summaryEn: Treat type hints as untrusted, check access on each read and isolate active content from the application origin.
level: 强制
chapter: '15'
domain: SEC
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - client-runtime
    - ssr
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 工单附件、文档预览和受限下载
sources:
  - key: owasp-file-upload
    basis: 文件声明类型可被伪造，存放位置与用户权限需要单独控制。
    boundary: 具体白名单、检查服务和隔离域由部署设计决定。CSP sandbox、iframe sandbox 与隔离源的组合形态为本条 LX 工程清单，不冒充 MDN/OWASP 指南原文。
  - key: mdn-x-content-type-options
    basis: MDN 说明 nosniff 两重效果：script/style 目标 MIME 不符时阻断请求；其他响应按声明的 Content-Type 原样使用、不嗅探推断。
    boundary: 前提是服务端 Content-Type 本身声明正确，nosniff 不替错误声明纠错。
  - key: mdn-content-disposition
    basis: MDN 说明 attachment 使浏览器下载而非内联呈现，filename/filename* 给保存名且两者同在时 filename* 优先，路径分隔符会被浏览器变换。
    boundary: 原件下载带 attachment 是本条对不可信内容的工程要求；文件名仍须服务端编码清洗，不得原样回显用户输入。
  - key: lx-engineering-policy
    basis: 预览必须消费获准版本，不得直接以应用权限呈现不可信活动内容。
    boundary: 明确公开的静态资源可以按公开缓存策略读取。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 需要存储与鉴权服务配合，前端资源回收测试仅能证明本地行为。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 核对服务端校验清单：实际格式（魔数/解析解码）、大小与解压上限、恶意文件扫描与隔离、文件名路径穿越、随机存储键与 Web 根外存放
    - 核对响应头与沙箱形态：服务端定 Content-Type、nosniff、原件 Content-Disposition、预览 CSP sandbox 与 iframe sandbox 属性、隔离源无应用 Cookie
    - 检查原件/缩略图/预览分别重新授权，短期地址绑定主体/租户/版本/用途且可撤销，日志不记完整地址，对象 URL 按 FE-PERF-003 回收
exceptions:
  allowed: true
  summary: 明确公开的静态资源可以按公开缓存策略读取。
  conditions:
    - 公开分发仍要约束发布主体和活动内容的执行环境
  approvalAndVerification: 按正文校验/响应头/沙箱清单逐项核对，并复测授权撤销后原件、缩略图、预览与短期地址均失效。
relatedRules:
  - FE-API-007
  - FE-API-008
  - FE-SEC-001
  - FE-SEC-002
  - FE-SEC-009
  - FE-PERF-003
keywords:
  zh:
    - 附件
    - 文件预览
    - 下载授权
    - 上传安全
  en:
    - file preview
    - attachment
    - content type
    - upload security
---

## 正文规定

文件选择器中的 `accept`、扩展名、声明类型和大小提示只用于尽早反馈，服务端按以下清单逐项校验，任一不满足即隔离/拒绝，不得把“已传输”显示为“可安全查看”：

- **实际格式**：以魔数与解析/解码结果判定真实类型（如图片须能解码、文档须能被受控解析器打开），与扩展名/声明类型不符即拒绝；校验上传权限、单文件与总量大小、文件个数。
- **解压与恶意内容**：压缩包限制条目数、解压后总大小与压缩比（防解压炸弹），条目路径拒绝 `../` 与绝对路径；按风险做恶意文件扫描，未通过/待检文件隔离存放、不可预览下载。
- **存储**：文件名只作展示元数据（清洗路径分隔符与控制字符，防路径穿越），落盘用随机存储键、置于 Web 根之外，不以用户文件名拼路径或 URL。

读取原件、缩略图和预览都要分别核对主体、租户、版本与授权，检查结果绑定具体版本字节。响应与呈现须满足：

- **响应头**：`Content-Type` 由服务端按校验结果确定并带 `X-Content-Type-Options: nosniff`；原件与活动内容下载带 `Content-Disposition: attachment`（文件名经编码清洗）；预览文档响应带 CSP 沙箱，两种形态不等效、按预览内容选：只加沙箱限制用 `Content-Security-Policy: sandbox`（不限制子资源加载）；转换后预览不需要任何子资源时用 `default-src 'none'; sandbox`（额外禁一切子资源，含图片/样式的预览会被打空，不要无脑套用）。禁止以应用源的 `text/html` 内联呈现不可信内容。
- **沙箱形态**：HTML、SVG 等活动内容优先可信转换后的静态结果；确需内嵌预览时用隔离源（独立域名/子域，不携带应用 Cookie、不与应用同源）加 `<iframe sandbox>`：脚本确需运行时按需单给 `allow-scripts`，但不得与 `allow-same-origin` 同给（同源内容两者齐备时可自行移除沙箱），逐项评审并记录。禁止把原始文件写入同源页面（`innerHTML`/`document.write` 等，见 FE-SEC-001）。
- **短期访问地址**：绑定主体、租户、文件版本与单一用途，设短有效期、可撤销、授权撤销即失效；禁止长期可分享地址，完整地址不得记入日志/遥测（见 FE-SEC-009）。本地预览的对象 URL 在最后消费者释放时回收（见 FE-PERF-003）。

## 原因与典型错误后果

附件替换后，旧检查结果可能被套在新字节上。即使详情接口拒绝访问，无鉴权的预览地址也可能继续暴露文件。

## 正例

```text
附件 D 第 3 版 → 待检（隔离存放），仅显示进度
第 3 版通过 → 有权限者取得该版本静态预览：服务端定 Content-Type + nosniff + CSP sandbox
原件下载 → 重新授权 + Content-Disposition: attachment；短期地址绑定主体/版本/用途、可撤销
替换为第 4 版 → 退回待检，迟到的第 3 版回执不解锁预览，旧短期地址失效
```

## 反例

```text
选择器只允许图片 → 上传完成即视为可信
沿用文件名命中上次检查 → 在应用页面直接内嵌原件
```

## 例外与不适用条件

明确公开的静态资源可以按公开缓存策略读取。公开分发仍要约束发布主体和活动内容的执行环境。

## 检查方式与覆盖边界

用无害样本覆盖类型不符（魔数与声明不一致）、超限、解压条目穿越、检查中替换和授权撤销。分别核对原件、缩略图和预览的响应头（Content-Type/nosniff/Content-Disposition/CSP sandbox）与沙箱形态，关闭面板后确认不再接收迟到结果、对象 URL 已回收。

需要存储与鉴权服务配合，前端资源回收测试仅能证明本地行为。
