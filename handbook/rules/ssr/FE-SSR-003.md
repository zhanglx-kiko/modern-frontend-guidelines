---
id: FE-SSR-003
titleZh: Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求
titleEn: Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads
summaryEn: 'Fetch initial SSR data in Nuxt 4 universal page setup via useFetch or useAsyncData with deterministic keys to reuse serialized payloads across hydration, while reserving raw $fetch for client user events and server-only routes.'
level: 强制
chapter: '11'
domain: SSR
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
    - ssr
    - hydration
    - client-runtime
  languages:
    - typescript
    - javascript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Vue
      version: '3.5+'
  metaFrameworks:
    - name: Nuxt
      version: '4.x'
  scenarios:
    - Nuxt 4 通用渲染（Universal SSR + Hydration）页面首屏数据预取与 Payload 复用
    - 准确区分 setup 首屏加载（useFetch / useAsyncData）与交互事件请求（$fetch）
sources:
  - key: nuxt-use-fetch-timeout
    basis: 'Nuxt 4 的 useFetch 可通过 timeout 限制请求等待时间，默认未设置。锁定版本 4.7.1 将其交给 useAsyncData 并向请求传入组合信号。'
    boundary: '示例截止时间来自项目选择。传入自定义处理器时还要继续向下传递 signal。'
  - key: nuxt-4-data-fetching
    basis: 'Nuxt 4 官方 Data Fetching 文档明确规定：通用渲染页面组件 setup 阶段应使用 useFetch 或 useAsyncData 将服务端响应序列化进 Payload 供水合复用，避免直接使用 $fetch 造成服务端与客户端双发请求；而客户端事件回调中应直接使用 $fetch。'
    boundary: '适用于 Nuxt 4 通用渲染（ssr: true）页面与组件 setup；客户端点击事件提交及 server/ 目录纯服务端处理器则应直接使用 $fetch，不可在事件处理器中误调用 useFetch。'
  - key: nuxt-4-request-headers-and-state
    basis: 'Nuxt 4 官方 useRequestHeaders 与 useState 文档及锁定 nuxt@4.7.1 源码确认：浏览器端 useRequestHeaders 返回空对象 {}；需要跨 SSR 与水合保持一致且可公开的请求推导值必须通过 useState 序列化传递，确保两端 useFetch key 与查询参数一致，避免水合错配与额外客户端 refetch。'
    boundary: '仅可向 useState 传递经清洗的公开展示标识，严禁序列化完整原始请求头、Cookie 或私有认证令牌。'
  - key: lx-engineering-policy
    basis: '凌霄版强制要求为动态参数的 useAsyncData / useFetch 提供确定性 key 并按需使用 pick/transform 裁剪 Payload 体积，避免缓存键冲突串数据与首屏 HTML 膨胀。'
    boundary: '属于 Nuxt 4 性能与正确性工程基线；具体外部接口契约校验仍需协同遵守 FE-API-001。'
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: '当前手册基线将本条登记为人工评审与真实浏览器网络核验；下游 Nuxt 4 工程须通过浏览器 Network 抓包/Playwright 请求计数断言确认首屏水合不重复请求同一接口。'
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - '核对通用渲染页面的 <script setup> 顶层是否存在直接 await $fetch(...) 导致服务端渲染与客户端水合双发同一请求'
    - '核对 useAsyncData 与动态路由/查询参数的 useFetch 是否提供了包含动态参数的确定性 key（禁止静态死 key 覆盖动态参数或使用随机 key）'
    - '核对按钮点击、表单提交等客户端事件处理器是否直接使用 $fetch（而非误调用依赖组件 setup 上下文的 useFetch / useAsyncData）'
    - '核对返回大对象或含内部多余字段的接口是否使用 pick 或 transform 裁剪，避免将无关字段全量序列化进 SSR HTML Payload'
exceptions:
  allowed: true
  summary: '客户端交互事件回调、纯服务端 Nitro 路由以及显式配置 ssr: false 的纯客户端局部获取场景应按规则选用 $fetch 或 client-only 选项，不属于违规。'
  conditions:
    - '用户点击提交表单、删除条目、分页加载更多等客户端交互事件处理器中，必须直接使用 $fetch，不得调用 useFetch / useAsyncData'
    - 'Nuxt server/api/ 目录下的纯服务端 Nitro 事件处理器内部发起下游请求时，应直接使用 $fetch（或 event.$fetch）'
    - '明确不需要参与 SEO 或首屏 HTML 渲染的次要客户端模块（如个人偏好推荐），可使用 useFetch(..., { server: false, lazy: true }) 跳过服务端阻塞并避免双发'
  approvalAndVerification: '首屏核心路由须通过 Playwright 监听浏览器网络请求验证初始导航水合阶段对同一首屏数据端点零重复请求，且路由参数切换后数据按确定性 key 正确刷新。'
relatedRules:
  - FE-SSR-001
  - FE-VUE-002
  - FE-API-001
keywords:
  zh:
    - Nuxt 4数据获取
    - useFetch
    - useAsyncData
    - SSR Payload复用
    - 避免重复请求
    - '$fetch边界'
  en:
    - nuxt 4 data fetching
    - useFetch
    - useAsyncData
    - ssr payload reuse
    - double fetching
    - '$fetch boundary'
---

## 正文规定

1. **通用渲染首屏数据获取必须使用 `useFetch` 或 `useAsyncData`**：在 Nuxt 4 通用渲染（`ssr: true`）页面或组件的 `<script setup>` 顶层拉取首屏数据时，**必须**使用 `useFetch` 或 `useAsyncData`，将服务端请求结果自动序列化写入 Nuxt SSR Payload，在客户端水合阶段直接命中复用，消除无意义的双发请求。
2. **严禁在 `<script setup>` 顶层裸调用 `$fetch` 获取首屏渲染数据**：在通用渲染组件的 `setup` 阶段直接 `await $fetch(...)` 不会写入 Nuxt Payload，导致服务端渲染执行一次请求、浏览器水合运行组件 `setup` 时又立刻重发一次完全相同的 HTTP 请求（Double Fetching）。
3. **准确区分 `$fetch` 的合法使用边界**：
   - **客户端交互事件**：表单提交、按钮点击触发保存/收藏、弹窗打开后按需拉取等用户交互事件回调中，**应当直接使用 `$fetch`**，因为此时页面已完成水合不会重复执行，且事件回调不在组件 `setup` 同步上下文内，不应调用 `useFetch` / `useAsyncData` 组合式函数；
   - **纯服务端路由**：`server/api/` 与 `server/routes/` 中的 Nitro 处理器内部发起上游请求时直接使用 `$fetch`。
4. **提供确定性 `key` 并裁剪 Payload 体积**：
   - 调用 `useAsyncData`（或需要跨组件共享/随动态参数刷新的 `useFetch`）时，**必须**提供包含全部关键查询参数的**确定性 `key`**（例如 `` () => `rule-detail-${route.params.id}` `` 或基于当前参数计算），严禁遗漏动态参数导致不同页面串用旧缓存，也严禁使用 `Math.random()` / `Date.now()` 破坏水合键匹配；
   - 对字段冗长的接口响应，应使用 `pick` 或 `transform` 仅保留首屏所需字段，避免臃肿 JSON 嵌入 HTML 拖慢首字节与水合解析；
   - **避免水合阶段依赖客户端不可见的 SSR 请求头**：`useRequestHeaders()` 在浏览器端固定返回 `{}`；若 `useFetch` 的 `key` 或 `query` 依赖 SSR 阶段从请求头解析出的公开标识，必须先通过按请求隔离的 `useState()` 将清洗后的公开标识序列化给客户端，禁止直接把完整原始请求头或敏感鉴权信息下发给浏览器。

## 原因与典型错误后果

- **双发请求放大后端负载并导致首屏闪烁**：在 `setup` 顶层裸用 `await $fetch('/api/rules')`，每个页面访问都会对后端接口造成双倍请求量；若两次请求间数据略有变化（如实时计数、排序微调），还会直接触发 Vue 客户端水合错配与界面跳动。
- **非确定性或静态冲突 `key` 造成串数据与水合失效**：``useAsyncData('rule', () => $fetch(`/api/rules/${id.value}`))`` 在 `id` 变化或并发渲染时容易读到错误缓存；若在 `key` 里拼入随机数，服务端和客户端算出的 `key` 不同，Payload 命中失败同样退化为重复请求。
- **在点击回调中误用 `useFetch` 触发上下文告警**：`useFetch` 与 `useAsyncData` 依赖 Nuxt 组件实例上下文进行生命周期挂载与清理，在异步点击回调中误用会导致内存泄漏风险或运行时上下文丢失警告。

## 正例

```vue
<script setup lang="ts">
import { computed, ref } from 'vue';

interface RuleDetail {
  readonly id: string;
  readonly title: string;
  readonly level: string;
  readonly summary: string;
}

const route = useRoute();
const ruleId = computed(() => String(route.params.id ?? ''));

// 合规一：通用渲染 setup 阶段使用 useAsyncData + 确定性动态 key + watch 联动，复用 SSR Payload
const {
  data: rule,
  status,
  error,
  refresh
} = await useAsyncData<RuleDetail>(
  () => `rule-detail-${ruleId.value}`,
  (_app, { signal }) =>
    $fetch<RuleDetail>(`/api/rules/${encodeURIComponent(ruleId.value)}`, { signal, retry: 0 }),
  {
    timeout: 8_000,
    watch: [ruleId],
    // 按需裁剪写入 HTML Payload 的字段，避免无用大字段拖慢水合
    pick: ['id', 'title', 'level', 'summary']
  }
);

const bookmarking = ref(false);
const bookmarkError = ref<string | null>(null);

// 合规二：客户端按钮点击事件中直接使用 $fetch（不在事件处理器内误用 useFetch）
async function handleBookmark(): Promise<void> {
  if (!rule.value || bookmarking.value) return;
  bookmarking.value = true;
  bookmarkError.value = null;
  try {
    await $fetch(`/api/rules/${encodeURIComponent(rule.value.id)}/bookmark`, {
      method: 'POST',
      signal: AbortSignal.timeout(8_000),
      retry: 0
    });
  } catch {
    bookmarkError.value = '收藏结果未确认，请先核实清单';
  } finally {
    bookmarking.value = false;
  }
}
</script>

<template>
  <article>
    <p v-if="status === 'pending'" role="status">正在加载规则...</p>
    <p v-else-if="error" role="alert">
      加载失败：{{ error.message }} <button type="button" @click="refresh()">重试</button>
    </p>
    <template v-else-if="rule">
      <h1>{{ rule.id }}：{{ rule.title }}</h1>
      <p>{{ rule.summary }}</p>
      <button type="button" :disabled="bookmarking" @click="handleBookmark">收藏规则</button>
      <button type="button" @click="refresh()">刷新</button>
      <p v-if="bookmarkError" role="alert">{{ bookmarkError }}</p>
    </template>
  </article>
</template>
```

## 反例

```vue
<script setup lang="ts">
import { ref } from 'vue';

const route = useRoute();

// 违规一：通用渲染 setup 顶层裸调 $fetch，服务端执行一次、浏览器水合再重发一次（Double Fetching）
const rule = await $fetch<{ id: string; title: string }>(`/api/rules/${String(route.params.id)}`);

// 违规二：useAsyncData 使用固定静态 key 读取动态路由参数，路由切换易命中错误缓存
const { data: related } = await useAsyncData('related-rules', () =>
  $fetch(`/api/rules/${String(route.params.id)}/related`)
);

const submitting = ref(false);

// 违规三：在客户端点击事件中误调用组合式函数 useFetch，而非直接使用 $fetch
async function handleSubmitBad(): Promise<void> {
  submitting.value = true;
  await useFetch(`/api/rules/${rule.id}/bookmark`, { method: 'POST' });
  submitting.value = false;
}
</script>

<template>
  <section>
    <h1>{{ rule.title }}</h1>
    <p>{{ related }}</p>
    <button type="button" :disabled="submitting" @click="handleSubmitBad">收藏</button>
  </section>
</template>
```

## 例外与不适用条件

- **客户端事件与纯服务端 Nitro 路由使用 `$fetch`**：点击提交、搜索防抖按钮触发或 `server/api/` 内服务间调用属于 `$fetch` 的标准适用场景，不受“必须使用 `useFetch`”约束。
- **非首屏次要客户端数据**：明确不需要出现在首屏 SSR HTML 中的内容，可使用 `useFetch(..., { server: false, lazy: true })` 延迟到客户端加载，以缩短服务端 TTFB。
- **纯 SPA 模式（`ssr: false`）**：全站显式关闭 SSR 时不生成服务端 Payload，但仍建议遵循事件回调使用 `$fetch` 与确定性缓存键规范，以便后续按需启用 SSR。

## 检查方式与覆盖边界

- **当前校验状态（`manual-only`）**：本仓库在隔离样板 `examples/vue-nuxt/`（Vue `3.5.47` + Nuxt `4.7.1`）中通过 `scripts/verify-examples.mjs` 实测 SSR Payload 复用（客户端零重复 `/api/rules` 请求）与仅请求头身份水合一致性；由于跨封装函数的隐蔽顶层 `$fetch` 难以由通用静态规则穷举拦截，全仓基线仍以网络抓包实测与人工评审兜底。
- **下游工程补充手段与覆盖边界**：下游 Nuxt 4 工程应在 Playwright 端到端测试中监听首屏加载阶段的网络请求列表，断言首屏接口在 SSR 响应返回后的水合期间客户端请求次数为 `0`，同时测试同页路由参数切换（如 `/rules/A` -> `/rules/B`）时能按动态 key 刷新而非回显旧缓存；静态检查器难以全面识别经自定义封装函数间接触发的 setup 顶层裸 `$fetch`，必须辅以网络层浏览器实测与代码评审。
