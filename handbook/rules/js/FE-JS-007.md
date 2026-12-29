---
id: FE-JS-007
titleZh: 由使用方启动和释放模块资源
titleEn: Give module resources an explicit owner
summaryEn: Keep reusable module imports safe in every supported host. Allocate per-instance subscriptions on demand and provide a matching disposer.
level: 推荐
chapter: '04'
domain: JS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
  languageVersion: ES2022+
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 共用 ES 模块、页面订阅、测试与服务端导入
sources:
  - key: ecma-module-evaluation
    basis: 模块记录在求值时执行模块体，后续求值复用记录的状态。
    boundary: 与组件挂载次数没有一一对应关系。
  - key: whatwg-dom-abortsignal
    basis: 传入 signal 的事件监听可随对应信号中止而移除。
    boundary: 不会自动释放与信号无关的其他资源。登记锚点落在 add-an-event-listener：信号已中止则不注册，中止时经 abort steps 移除监听器。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓没有自动检测任意导入链副作用的工具，需在目标宿主核验。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 无 window 的环境导入正例不应失败。启动两次，释放一份，再触发 resize，仅剩另一份响应。全部释放后不再响应。
exceptions:
  allowed: true
  summary: 应用入口可以承担明确的全局初始化。
  conditions:
    - 例如必须在其他模块前加载的环境补丁，需标明宿主、导入顺序和重复加载策略。
  approvalAndVerification: 核对模块导入环境与资源实际所有者。
relatedRules:
  - FE-PERF-003
  - FE-SSR-001
  - FE-SSR-008
  - FE-GEN-003
keywords:
  zh:
    - 模块副作用
    - 初始化
    - 导入即执行
    - 监听器泄漏
    - 卸载清理
  en:
    - module side effects
    - initialization
    - import time
    - dispose
    - subscription
---

## 正文规定

共享模块尽量只在顶层声明类型、常量和函数。依赖 DOM、会话或页面实例的资源，由使用方在该环境就绪时启动，并保存对应释放函数。一次初始化涉及多项资源时，后一步失败也要释放已取得的部分。

检查静态导入整条依赖链。只在调用函数前判断浏览器环境，挡不住被导入模块在求值时访问 `window`。

## 原因与典型错误后果

页面尚未挂载，测试仅导入工具就注册了全局监听。路由切换后旧回调持有失效对象。反过来，重进页面也不能指望同一个模块每次重新求值来恢复已释放的监听。

## 正例

```js
// host 限定为 window 类对象（具备 innerWidth 与 resize 事件）；
// 元素尺寸监听应改用 ResizeObserver，不得把元素当 host 传入。
export function watchViewport(host, update) {
  const controller = new AbortController();
  host.addEventListener('resize', () => update(host.innerWidth), {
    signal: controller.signal
  });
  return () => controller.abort();
}

// 多资源初始化：后一步失败时逆序释放已取得的部分，不留半初始化状态。
// 释放函数幂等：重复调用只释放一次；某个 dispose 抛错不跳过其余释放。
export function startSessionResources(openSocket, startTimer) {
  const disposers = [];
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const errors = [];
    for (const dispose of [...disposers].reverse()) {
      try {
        dispose();
      } catch (error) {
        errors.push(error);
      }
    }
    if (errors.length > 0) throw new AggregateError(errors, '释放资源失败');
  };
  try {
    disposers.push(openSocket());
    disposers.push(startTimer());
  } catch (error) {
    try {
      release();
    } catch (releaseError) {
      console.error('回滚释放失败', releaseError); // 占位：换成受控上报，别盖住原始 error
    }
    throw error;
  }
  return release;
}
```

## 反例

```js
export let width = window.innerWidth;
window.addEventListener('resize', () => {
  width = window.innerWidth;
});
```

## 例外与不适用条件

应用入口可以承担明确的全局初始化。例如必须在其他模块前加载的环境补丁，需标明宿主、导入顺序和重复加载策略。

## 检查方式与覆盖边界

无 window 的环境导入正例不应失败。启动两次，释放一份，再触发 resize，仅剩另一份响应。全部释放后不再响应。

本仓没有自动检测任意导入链副作用的工具，需在目标宿主核验。
