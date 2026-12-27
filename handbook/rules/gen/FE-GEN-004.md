---
id: FE-GEN-004
titleZh: 按变化原因复用逻辑，避免无意义包装
titleEn: Share policies that change together
summaryEn: Extract shared decisions when callers have the same contract. Keep similar-looking policies separate if they can change independently.
level: 推荐
chapter: '01'
domain: GEN
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+ / TypeScript 6.0
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 多入口校验、共享工具和业务阈值抽取
sources:
  - key: google-ts-styleguide
    basis: 描述性命名便于看清两个调用点分别承担的责任。
    boundary: 命名建议仅作辅助，不决定复用范围，也不支撑复用边界主条款。
  - key: lx-engineering-policy
    basis: 按契约及变更归属选择复用边界。
    boundary: 不以重复行数或调用次数设置门禁。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 重复度工具不能判断规则是否同源，本仓依赖场景评审。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 仅把报表上限调至 4 MiB，检查 3 MiB 文件在头像处仍被拒绝，在报表预览和发送处均获放行。
exceptions:
  allowed: true
  summary: 第三方适配器或稳定公共入口可以刻意保持很薄。
  conditions:
    - 若透传层确实隔离供应商实现，保留调用契约和替换测试。
  approvalAndVerification: 说明改动一次业务决策时应受影响的调用者。
relatedRules:
  - FE-GEN-002
  - FE-CMP-002
  - FE-ARCH-001
keywords:
  zh:
    - 重复逻辑
    - 过度抽象
    - 无意义包装
    - 重复造轮子
  en:
    - duplicate logic
    - overengineering
    - wrapper
    - shared policy
---

## 正文规定

先列出调用者的输入、失败处理和规则负责人。两处都判定同一退款期限，就让两处引用同一个领域判断。头像与报表附件恰好都有大小上限，可共用字节校验，分别保留各自的限额。

新包装应解释自己承担的转换、约束或隔离职责。只有透传、改名，或必须传入页面名才能决定每一步的辅助层，优先移除或缩小。

## 原因与典型错误后果

若把两个同为 2 MiB 的限额合并，放宽报表上传就会意外放宽头像限制。反过来，预览与发送分别抄写上限，又可能在等于上限时给出相反结果。

## 正例

```ts
const avatarLimitBytes = 2 * 1024 ** 2;
const reportLimitBytes = 2 * 1024 ** 2;

function withinLimit(bytes: number, limit: number) {
  return Number.isSafeInteger(bytes) && bytes > 0 && bytes <= limit;
}
export const fitsAvatar = (bytes: number) => withinLimit(bytes, avatarLimitBytes);
export const fitsReport = (bytes: number) => withinLimit(bytes, reportLimitBytes);
// 报表预览和发送共用同一个 fitsReport 判断，不各抄一份上限
export const reportEntryPoints = { preview: fitsReport, send: fitsReport };
```

## 反例

```ts
const globalFileLimit = 2 * 1024 ** 2;
const fits = (size: number) => Number.isSafeInteger(size) && size > 0 && size <= globalFileLimit;
const genericCheck = (size: number) => fits(size);
export const fitsReport = genericCheck;
export const fitsAvatar = genericCheck;
```

## 例外与不适用条件

第三方适配器或稳定公共入口可以刻意保持很薄。若透传层确实隔离供应商实现，保留调用契约和替换测试。

## 检查方式与覆盖边界

仅把报表上限调至 4 MiB，检查 3 MiB 文件在头像处仍被拒绝，在报表预览和发送处均获放行。

重复度工具不能判断规则是否同源，本仓依赖场景评审。
