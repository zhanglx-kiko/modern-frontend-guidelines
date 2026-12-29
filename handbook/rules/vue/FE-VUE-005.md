---
id: FE-VUE-005
titleZh: 在 KeepAlive 停用时暂停仅属于可见页的工作
titleEn: Pause view-owned work when a Vue KeepAlive instance deactivates
summaryEn: Pair activation and deactivation for cached views. Start once, release on removal and guard late asynchronous results across reactivation.
level: 推荐
chapter: '08'
domain: VUE
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Vue
      version: 3.5.x
  metaFrameworks: []
  scenarios:
    - 缓存监控页保留筛选条件，但切走后不应继续刷新或监听窗口
sources:
  - key: vue-keep-alive-lifetime
    basis: 缓存实例移出 DOM 时进入停用状态。激活钩子也在初次挂载时调用，停用钩子也在卸载时调用。
    boundary: Vue 不会替应用自动暂停全部外部订阅，后台任务寿命按业务划分。
  - key: whatwg-dom-abortsignal
    basis: 注册事件时传入 signal，信号中止后对应监听器被移除。
    boundary: 不支持该选项的目标环境需保留处理函数并显式解除监听。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: Nuxt 目录未配置此类缓存切换。需要使用目标路由的真实缓存策略验证。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 重新激活会不会叠加监听，停用期间的结果能否在恢复后误写？
exceptions:
  allowed: true
  summary: 任务必须跨页面继续时，将其交给寿命更长的拥有者。
  conditions:
    - 例如全局任务中心，而组件只订阅可见期间的进度。
  approvalAndVerification: 注明谁负责最终停止，并验证缓存淘汰与退出账号。
relatedRules:
  - FE-VUE-002
  - FE-PERF-003
  - FE-ASYNC-001
keywords:
  zh:
    - Vue页面缓存
    - 停用不卸载
    - 后台轮询
    - 重复监听
  en:
    - KeepAlive
    - onActivated
    - onDeactivated
    - cached instance
---

## 正文规定

被 `<KeepAlive>` 缓存的页面，区分组件仍在内存与页面仍可见。只服务当前可见页的监听、轮询和订阅应随 `onActivated` 启动，随 `onDeactivated` 停止。`onDeactivated` 在缓存淘汰/组件卸载时亦会调用，故同一释放逻辑同时覆盖停用与移除，无需再在卸载钩子重复释放同一资源（释放须幂等）。启动和释放都要能重复调用，不要同时在挂载和激活时各建一份。

若订阅会发起请求，停用时还要让旧批次失效：每次激活递增代次计数，响应提交前核对代次未变。再次激活后即使筛选条件相同，也不能仅凭 `active === true` 接收上次的迟到结果。

## 原因与典型错误后果

切换到其他标签后，缓存组件可能仍未卸载。只在卸载时释放会让隐藏页继续占用资源，回到原页还可能叠加新的订阅。

## 正例

此组件在 `<KeepAlive>` 缓存中运行，`loadWidth` 由调用方注入。重新激活时先读取当前宽度并监听变化，同时发起一次异步刷新；停用递增代次，迟到结果在提交点被代次守卫挡下。

```vue
<script setup lang="ts">
import { onActivated, onDeactivated, ref } from 'vue';

const props = defineProps<{ loadWidth: () => Promise<number> }>();
const width = ref<number>();
let events: AbortController | undefined;
let generation = 0;

onActivated(() => {
  if (events) return;
  events = new AbortController();
  const current = ++generation;
  const measure = () => {
    width.value = window.innerWidth;
  };
  measure();
  window.addEventListener('resize', measure, { signal: events.signal });
  // 异步批次带代次：停用后迟到的结果在提交点核对代次，旧批次不写回
  props
    .loadWidth()
    .then((loaded) => {
      if (current === generation) width.value = loaded;
    })
    .catch(() => {
      // 刷新失败保留当前宽度；错误呈现由调用方约定，不在此静默改状态
    });
});

onDeactivated(() => {
  generation += 1; // 让在途批次失效，再激活也不能凭 active 接收迟到结果
  events?.abort();
  events = undefined;
});
</script>

<template>
  <p>视口宽度 {{ width ?? '待测量' }}</p>
</template>
```

## 反例

```vue
<script setup lang="ts">
import { onActivated, onUnmounted, ref } from 'vue';

const width = ref<number>();
let last: AbortController | undefined;
onActivated(() => {
  last = new AbortController();
  window.addEventListener(
    'resize',
    () => {
      width.value = window.innerWidth;
    },
    { signal: last.signal }
  );
});
onUnmounted(() => last?.abort());
</script>
```

## 例外与不适用条件

未放入缓存树的普通页面用挂载与卸载钩子。`v-show` 只切换显示状态，不能依赖激活钩子。若任务在隐藏后仍需运行，应由页面外的拥有者维护并提供退订接口。

## 检查方式与覆盖边界

在测试中观测宽度值与请求次数（`measure` 是激活回调内的局部闭包，外部数不了它的调用次数）。初次进入、切出、重新进入后分别改变窗口宽度并派发 `resize`：宽度应依次更新、不更新、更新；停用期放行迟到的异步刷新，宽度不得被旧批次改写。超过缓存容量后淘汰该页再派发，宽度不应再变。反例在停用期仍响应，且只能取消最后一份监听。
