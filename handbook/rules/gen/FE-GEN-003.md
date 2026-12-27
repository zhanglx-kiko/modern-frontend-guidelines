---
id: FE-GEN-003
titleZh: 让判断可重复执行，把写入留给明确的操作入口
titleEn: Separate repeatable decisions from commands
summaryEn: Keep eligibility checks repeatable. Trigger writes once at the action boundary and distinguish failed follow-up work from the original outcome.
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
    - 预览和提交共用校验，提交成功后还需刷新列表
sources:
  - key: google-ts-styleguide
    basis: Google 建议缩小可能抛错的 try 块，便于识别故障来源。
    boundary: 企业风格参考，仅作辅助，不支撑「判断与写入分离」主条款，也不限制函数行数。
  - key: lx-engineering-policy
    basis: 把可重算的判断与写操作分开，按实际完成阶段决定恢复动作。
    boundary: 按副作用归属拆分，允许同一入口负责编排。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未自动判定业务函数是否会写入，需追踪调用方和实际副作用。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 连续运行预览与校验，库存应不变。让写入成功后刷新失败，再点恢复，写入仍应只有一次。
exceptions:
  allowed: true
  summary: 同一操作可以在一个短函数内完成。
  conditions:
    - 读写确需联动时，在命令内部执行并标明效果，避免多个入口分别实现。
  approvalAndVerification: 评审时标出所有写入、失败出口和可重试步骤。
relatedRules:
  - FE-GEN-002
  - FE-CMP-001
  - FE-API-002
keywords:
  zh:
    - 函数职责
    - 纯函数
    - 副作用
    - 重复执行
    - 刷新失败
  en:
    - pure function
    - side effect
    - command
    - failed refresh
---

## 正文规定

按钮可用性、预览和最终提交若依赖同一条件，提取只读判断。时间、权限快照等会改变结果的输入由调用方明确提供。判断函数不应清草稿、发请求、消费额度或弹通知。

把写入放在意图明确的入口。若写入已有成功回执，后续列表刷新失败只重试读取，并把刷新失败的原因带出来上报或展示，别只留一个 stale 标志。写入自身超时按 `FE-API-002` 查证结果。

## 原因与典型错误后果

渲染和表单校验都可能多次执行。把扣减放进 `canReserve`，打开预览就可能耗尽库存。把写入和刷新包进同一层失败提示，会引导用户重复下单。

## 正例

```ts
export function canReserve(remaining: number, amount: number) {
  return (
    Number.isSafeInteger(remaining) &&
    remaining >= 0 &&
    Number.isSafeInteger(amount) &&
    amount > 0 &&
    amount <= remaining
  );
}

// 调用方已按 FE-API-002 限制并发，reserve 只在确认成功时兑现。
export async function reserveAndRefresh(
  reserve: () => Promise<string>,
  reload: () => Promise<void>
) {
  const receipt = await reserve();
  try {
    await reload();
    return { receipt, stale: false };
  } catch (error) {
    // 显示回执，提供“刷新列表”；失败原因保留下来上报，别吞掉
    return { receipt, stale: true, refreshError: error };
  }
}
```

## 反例

```ts
function canReserve(stock: { remaining: number }, amount: number) {
  if (stock.remaining < amount) return false;
  stock.remaining -= amount; // 每次评估按钮状态都会扣减
  return true;
}
```

## 例外与不适用条件

同一操作可以在一个短函数内完成。读写确需联动时，在命令内部执行并标明效果，避免多个入口分别实现。

## 检查方式与覆盖边界

连续运行预览与校验，库存应不变。让写入成功后刷新失败，再点恢复，写入仍应只有一次。

本仓未自动判定业务函数是否会写入，需追踪调用方和实际副作用。
