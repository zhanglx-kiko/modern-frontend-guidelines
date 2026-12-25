---
id: FE-SEC-005
titleZh: 对文件接收、读取和预览分别设防
titleEn: Authorize file access and isolate previews
summaryEn: Treat type hints as untrusted, check access on each read and isolate active content from the application origin.
level: 强制
chapter: '15'
domain: SEC
status: active
introducedIn: 0.1.0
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
    boundary: 具体白名单、检查服务和隔离域由部署设计决定。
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
    - 检查下载是否重新授权，短期访问地址的有效期与撤销能力是否符合业务约定。
exceptions:
  allowed: true
  summary: 明确公开的静态资源可以按公开缓存策略读取。
  conditions:
    - 公开分发仍要约束发布主体和活动内容的执行环境
  approvalAndVerification: 检查下载是否重新授权，短期访问地址的有效期与撤销能力是否符合业务约定。
relatedRules:
  - FE-API-007
  - FE-API-008
  - FE-SEC-001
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

文件选择器中的 `accept`、扩展名、声明类型和大小提示用于尽早反馈。服务端还要校验上传权限、大小和实际格式，按风险隔离待检文件。不得把“已传输”显示为“可安全查看”。

读取原件、缩略图和预览都要核对主体、租户、版本与授权。对来源不明的 HTML、SVG 等活动内容优先使用可信转换后的静态结果；需要原件时采用受控下载或经过评审的隔离源和沙箱。禁止把原始文件写入同源页面或将长期可分享的访问地址记入日志。

## 原因与典型错误后果

附件替换后，旧检查结果可能被套在新字节上。即使详情接口拒绝访问，无鉴权的预览地址也可能继续暴露文件。

## 正例

```text
附件 D 第 3 版 → 待检，仅显示进度
第 3 版通过 → 有权限者取得该版本的静态预览
替换为第 4 版 → 退回待检，迟到的第 3 版回执不解锁预览
```

## 反例

```text
选择器只允许图片 → 上传完成即视为可信
沿用文件名命中上次检查 → 在应用页面直接内嵌原件
```

## 例外与不适用条件

明确公开的静态资源可以按公开缓存策略读取。公开分发仍要约束发布主体和活动内容的执行环境。

## 检查方式与覆盖边界

用无害样本覆盖类型不符、超限、检查中替换和授权撤销。分别核对原件、缩略图和预览响应，关闭面板后确认不再接收迟到结果。

需要存储与鉴权服务配合，前端资源回收测试仅能证明本地行为。
