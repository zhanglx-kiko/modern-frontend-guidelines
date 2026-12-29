---
id: FE-GEN-005
titleZh: 关键前置条件缺失时停止操作并区分原因
titleEn: Stop when a required decision is missing
summaryEn: Keep unresolved, denied and allowed states distinct before consequential actions. Never let a missing field authorize a write.
level: 强制
chapter: '01'
domain: GEN
status: active
introducedIn: '1.0.0'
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
    - 审批、删除和批量操作所需前置条件可能迟到或缺失
sources:
  - key: ecma-optional-chain
    basis: 可选链可把空基值的读取短路为 undefined。
    boundary: 语言不会替业务决定缺失值的含义。
  - key: lx-engineering-policy
    basis: 关键写入依赖明确肯定结论，状态未知时提供恢复途径。
    boundary: 前端判断只控制交互，服务端仍需独立授权。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未连接业务权限服务，需要人工核实状态与请求记录。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 依次测试未返回、拒绝、失败、其他对象的允许和当前对象的允许。只有最后一种可进入确认，确认前写请求均为零。其他对象的结论应提示重新获取，不要显示成加载中或重试。
exceptions:
  allowed: true
  summary: 非关键展示信息可以缺省。
  conditions:
    - 例如允许用占位图替代缺失头像，前提是不会据此决定身份或权限。
  approvalAndVerification: 在评审中核对缺失字段与决策之间的实际依赖。
relatedRules:
  - FE-GEN-001
  - FE-TS-002
  - FE-API-001
keywords:
  zh:
    - 防御性编程
    - 可选链
    - 权限未加载
    - 缺失字段
    - 默认放行
  en:
    - defensive programming
    - optional chaining
    - missing permission
    - fail closed
---

## 正文规定

决定能否删除、发布或扣减的必需数据缺失时，必须停止对应写入。区分尚未加载、加载失败、明确拒绝和允许，为可恢复状态提供重新获取入口。结论属于其他对象时单独算过期，别混进加载中或重试。禁止用 `?.`、宽松的否定条件或非空断言把未知当作成功。

操作入口再次核对当前对象与状态。权限来自已校验且与当前会话匹配的响应，服务端仍须检查请求本身。

## 原因与典型错误后果

页面从甲切到乙，乙的权限还未返回。`canDelete !== false` 对 `undefined` 也成立，误放行的操作会在错误对象上发起请求。

## 正例

```ts
type Access =
  | { state: 'loading'; id: string }
  | { state: 'error'; id: string }
  | { state: 'ready'; id: string; canDelete: boolean };

export function deleteAction(id: string, access: Access) {
  if (access.id !== id) return 'stale'; // 他对象的结论过期了，重新获取，别报加载中
  if (access.state === 'error') return 'retry';
  if (access.state === 'loading') return 'loading';
  return access.canDelete ? 'confirm' : 'denied';
}
```

## 反例

```ts
export function mayDelete(access?: { canDelete?: boolean }) {
  return access?.canDelete !== false;
}
```

## 例外与不适用条件

非关键展示信息可以缺省。例如允许用占位图替代缺失头像，前提是不会据此决定身份或权限。

## 检查方式与覆盖边界

依次测试未返回、拒绝、失败、其他对象的允许和当前对象的允许。只有最后一种可进入确认，确认前写请求均为零。其他对象的结论应提示重新获取，不要显示成加载中或重试。

本仓未连接业务权限服务，需要人工核实状态与请求记录。
