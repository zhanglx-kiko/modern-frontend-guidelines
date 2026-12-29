---
id: FE-SSR-003
titleZh: Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求
titleEn: Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads
summaryEn: 'Reuse SSR data across hydration in Nuxt 4. Give independent results distinct keys. A single current list can use a fixed key. Reuse matching payload on initial load only and refresh the existing instance when inputs change. The useAsyncData signal and timeout example requires Nuxt 4.2.0 or later.'
level: 强制
chapter: '11'
domain: SSR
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
  - key: nuxt-async-data
    basis: 响应式键可以区分目标。watch 可以在参数变化时重新读取。同键调用共享数据、错误与加载状态。
    boundary: 同键须统一处理器及数据处理选项。监听只负责刷新，不能隔离两个结果。
  - key: nuxt-413-async-data-source
    basis: Nuxt 4.1.3 以 handler(nuxtApp) 调用处理器。
    boundary: 直接解构第二个参数会在进入函数体前失败。
  - key: nuxt-413-fetch-source
    basis: Nuxt 4.1.3 的 useFetch 已自行创建取消控制器并设置超时计时器。
    boundary: 该能力不能推及同版 useAsyncData，其他版本须按实际实现核对。
  - key: nuxt-42-abort-control
    basis: Nuxt 4.2 发布说明介绍了向 useAsyncData 处理器传递取消信号的能力。
    boundary: 处理器仍需将信号交给底层请求。
  - key: nuxt-420-async-data-source
    basis: Nuxt 4.2.0 的 useAsyncData 支持 timeout 并把组合信号传给处理器的第二个参数。
    boundary: 示例依赖 AbortSignal.timeout。在水合之外，默认缓存允许 watch 命中 static.data，命中后直接返回 success。refresh:manual 和 refresh:hook 跳过该静态缓存。
  - key: nuxt-420-payload-client-source
    basis: 客户端跨路径导航时加载预渲染载荷，将数据写入 nuxtApp.static.data。
    boundary: 静态载荷按路由路径加载，不能随页码和筛选自动更新。
  - key: nuxt-420-cache-default-source
    basis: granularCachedData 默认开启，异步数据执行会在监听刷新时检查缓存。
    boundary: 示例用当前读取实例的 getCachedData 控制复用条件，保留项目的全局缓存配置。
  - key: nuxt-471-async-data-source
    basis: 锁定版在水合之外仅为 initial 读取默认静态缓存。
    boundary: 首次进入时仍要验证参数。内置 watch 可合并进行中的读取，需及时取消旧请求时可直接调用已有实例的 refresh。
  - key: nuxt-use-fetch-timeout
    basis: 'Nuxt 4 的 useFetch 可通过 timeout 限制请求等待时间，默认未设置。锁定版本 4.7.1 将其交给 useAsyncData 并向请求传入组合信号。'
    boundary: '示例截止时间来自项目选择。传入自定义处理器时还要继续向下传递 signal。'
  - key: nuxt-4-data-fetching
    basis: '通用渲染页面可用 useFetch 或 useAsyncData 将服务端数据交给水合阶段复用。裸调 $fetch 缺少这一步，可能重复请求。'
    boundary: '客户端提交可使用 $fetch 或已有请求层。已在 setup 建立的读取实例可以从事件中触发 refresh。'
  - key: nuxt-4-request-headers-and-state
    basis: '浏览器端 useRequestHeaders 返回空对象。通过 useState 等可序列化状态传递经清洗的公开标识，可使两端的键和查询参数一致。'
    boundary: '仅可向 useState 传递经清洗的公开展示标识，严禁序列化完整原始请求头、Cookie 或私有认证令牌。'
  - key: lx-engineering-policy
    basis: 独立结果按影响结果的公开参数分键。只保留当前结果的单一列表可用固定键，监听全部相关参数并刷新。
    boundary: 两种方式都要保持服务端与水合端一致，排除过期响应。固定键只复用查询匹配的首次载荷，刷新读取最新输入。键不能代替授权或数据契约校验。
verification:
  methods: [unit, browser, manual]
  coverage: partial
  coverageSummary: 正文单测核对处理器签名、首次载荷匹配及刷新跳过缓存。Nuxt 4.7.1 样板验证 useFetch 水合复用、超时和重试。实际部署的预渲染入口、查询组合和同键消费者需按业务复核。
  checkers: []
  fixtures: []
  tests:
    [
      tests/unit/doc-examples.test.ts,
      scripts/verify-examples.mjs,
      scripts/lib/example-network-checks.mjs
    ]
  manualReviewPoints:
    - '核对通用渲染页面的 <script setup> 顶层是否存在直接 await $fetch(...) 导致服务端渲染与客户端水合双发同一请求'
    - 独立结果是否按所有影响结果的公开参数分键？单列表使用固定键时，是否监听全部相关参数并刷新，拒绝迟到结果？
    - 从另一条路由进入预渲染页时，固定键是否只复用匹配当前查询的首次载荷？分别改页码和筛选，核对每次新请求、最终结果和失败重试。
    - 同键调用是否确实要共享状态，处理器和处理选项是否一致？并排打开两项后，只刷新其中一项验证隔离。
    - 使用处理器第二参 signal 和 timeout 的 useAsyncData 示例要求 Nuxt 4.2.0 起。两端是否支持 AbortSignal.timeout，旧版请求层能否取消并限制等待时间？
    - '核对按钮点击和提交回调是否复用请求层或触发既有读取实例，避免临时创建 useFetch / useAsyncData 实例。'
    - '核对接口是否先在服务端完成字段授权，再由处理器或 pick、transform 裁剪展示字段。检查切换路由时不能显示上一个目标。'
exceptions:
  allowed: true
  summary: '客户端交互事件回调、纯服务端 Nitro 路由以及显式配置 ssr: false 的纯客户端局部获取场景应按规则选用 $fetch 或 client-only 选项，不属于违规。'
  conditions:
    - '提交表单、删除条目可使用已有请求服务或 $fetch。读取更多内容时也可以触发已声明的加载函数。'
    - '纯服务端 Nitro 事件处理器向下游请求时无需生成水合数据。'
    - '明确不需要参与 SEO 或首屏 HTML 渲染的次要客户端模块（如个人偏好推荐），可使用 useFetch(..., { server: false, lazy: true }) 跳过服务端阻塞并避免双发'
  approvalAndVerification: 首屏水合不重复请求。独立目标切换后核对各自数据，固定键单列表分别从预渲染与动态入口进入，逐项改变筛选和页码，核对实际请求、恢复与最终显示。
relatedRules:
  - FE-SSR-001
  - FE-SSR-008
  - FE-VUE-002
  - FE-API-001
  - FE-API-002
  - FE-SSR-007
keywords:
  zh:
    - Nuxt 4数据获取
    - useFetch
    - useAsyncData
    - SSR Payload复用
    - 避免重复请求
    - 固定键
    - 监听刷新
    - '$fetch边界'
  en:
    - nuxt 4 data fetching
    - useFetch
    - useAsyncData
    - ssr payload reuse
    - double fetching
    - shared state
    - reactive keys
    - '$fetch boundary'
---

## 正文规定

在 Nuxt 4 通用渲染页面的 `setup` 中获取首屏数据时，用 `useFetch` 或 `useAsyncData` 将结果交给水合阶段复用。不要在两端都会执行的顶层裸调 `$fetch`。请求处理器应只读取数据，返回有意义且可序列化的值。无匹配记录可返回空列表，避免用 `undefined` 代表加载成功。

- **独立保留的结果要分键。** 服务端与水合端对同一目标使用相同的确定性键。需要同时保留或分别复用的详情、对比栏和分页结果，键要区分全部影响结果的公开参数，例如编号、语言和页码。`useFetch` 的自动键已满足时无需重复声明。禁止用时间戳、随机数或凭据拼键。
- **单一列表只保留当前结果时可用固定键。** 监听每个影响结果的参数，变化后按最新值刷新。核对目标版本的内置 `watch` 是否满足刷新和取消要求，也可在统一的参数变更入口调用已有实例的 `refresh()`。只在首次加载且载荷匹配当前查询时复用缓存。确认参数变更、手动刷新和重试会执行最新查询。选用一个参数刷新入口。加载中、失败或响应乱序时都不能把旧结果当作当前结果。
- **同键表示愿意共享状态。** `data`、`error`、`status` 等会共享。同键调用须统一处理器及影响结果的选项（如 `deep`、`transform`、`pick`、`getCachedData`、`default`）；`middleware`、`serialize` 等选项是否参与同键一致性检查随版本而异，须按所用版本文档核对，不得凭清单假定。不同的 `watch` 或 `immediate` 不能隔离数据。
- **保留必要的公开数据。** 服务端先校验权限，再用处理器、`pick` 或 `transform` 裁剪合法响应。浏览器端 `useRequestHeaders()` 返回空对象。如果查询依赖请求头推导出的公开展示标识，可用按请求隔离的 `useState()` 传递清洗后的值。禁止下发原始请求头、Cookie 或私有令牌。
- **区分发起写入和刷新读取。** 用户提交走已有写入服务或 `$fetch`。刷新可调用先前创建的 `refresh` 或 `execute`，不要在点击回调中临时创建依赖组件初始化上下文的组合式函数实例。

## 原因与典型错误后果

裸调 `$fetch` 没有把结果交给水合阶段，浏览器可能再请求一次。如果两次数据不同，用户会看到首屏跳动。更隐蔽的是详情 A 与 B 共享静态键却没有声明刷新条件。此时地址已经变为 B，收藏按钮还可能指向 A。

## 正例

**以下两个片段使用 Nuxt 4.2.0 起的 `useAsyncData` 签名**，处理器第二个参数提供 `signal`，选项支持 `timeout`。本仓锁定 4.7.1。服务端和浏览器都要支持 `AbortSignal.timeout`，否则由请求层设置定时中止并在结束时清理。8 秒是示例选值。

Nuxt 4.0、4.1 项目可用单参处理器，把读取交给支持超时和取消的请求层，目标变化时取消旧请求并丢弃迟到结果。也可核对所用版本的 `useFetch` 后采用它。4.1.3 的 `useFetch` 已有自己的超时控制，同版 `useAsyncData` 只传入 `nuxtApp`。不能给第二参补默认空对象来掩盖缺失的取消和超时保障。

详情按公开编号分键。键随路由变化，无需再对编号添加一份 `watch`。仅当返回编号与当前目标一致时才显示详情。

```vue
<script setup lang="ts">
import { computed } from 'vue';

const route = useRoute();
const ruleId = computed(() => {
  const id = route.params.id;
  return typeof id === 'string' && /^FE-[A-Z][A-Z0-9]{1,11}-[0-9]{3}$/.test(id) ? id : '';
});

const {
  data: rule,
  status,
  error,
  refresh
} = await useAsyncData(
  () => `rule-detail-${ruleId.value}`,
  async (_app, { signal }) => {
    const id = ruleId.value;
    if (!id) throw new Error('编号无效');
    const raw: unknown = await $fetch(`/api/rules/${id}`, { signal, retry: 0 });
    if (
      typeof raw !== 'object' ||
      raw === null ||
      Array.isArray(raw) ||
      !('id' in raw) ||
      raw.id !== id ||
      !('title' in raw) ||
      typeof raw.title !== 'string' ||
      !raw.title.trim() ||
      !('summary' in raw) ||
      typeof raw.summary !== 'string'
    ) {
      throw new Error('详情与目标不匹配或字段无效');
    }
    return { id, title: raw.title, summary: raw.summary };
  },
  { timeout: 8_000 }
);
</script>

<template>
  <article>
    <p v-if="!ruleId" role="alert">编号无效，请返回规则目录。</p>
    <p v-else-if="status === 'pending'" role="status">正在加载规则…</p>
    <p v-else-if="error || !rule || rule.id !== ruleId" role="alert">详情加载失败，请重试。</p>
    <template v-else>
      <h1>{{ rule.id }} · {{ rule.title }}</h1>
      <p>{{ rule.summary }}</p>
    </template>
    <button v-if="ruleId" type="button" :disabled="status === 'pending'" @click="refresh()">
      {{ error ? '重试' : '刷新' }}
    </button>
  </article>
</template>
```

若该页还支持收藏，在点击回调中调用项目已有的写入方法，由其通过 `$fetch` 发送请求，并按 `FE-API-002` 区分业务成功、失败和结果未知。详情的刷新只承担读取，不能重放写操作。

下例只保留一份当前列表，继续使用 Nuxt 4.2.0 起的 API。4.2.0 默认允许监听刷新读到同键的预渲染载荷，可能直接返回旧结果和 success。4.7.1 默认在水合之外只为首次加载读取静态载荷。示例显式约束两个版本都只复用匹配参数的首次载荷，并保留 SSR 水合复用。`page` 和 `filter` 是响应式引用，`readPage` 是会传递取消信号并校验响应的项目读取函数（以下为节选，`page`/`filter`/`readPage`/`watch`/`computed` 的声明与导入省略，不可独立编译）。Nuxt 4.7.1 会在 `useAsyncData` 的执行链中捕获读取或转换失败，把错误写入实例的 `error` 并将 `status` 设为 `error`；`refresh()` 返回的 Promise 随后正常兑现。需要感知失败时读 `error` 状态，而不是给这个 Promise 再套一层拒绝处理。每次读取都取当时的值。用一个 Vue 监听器在参数变化时调用已有实例的 `refresh()`，新读取可取消进行中的旧读取。用户主动刷新和失败重试也调用该方法。`visiblePage` 只向视图提供与当前查询相符的成功结果。

```ts
type CatalogPage = Awaited<ReturnType<typeof readPage>>;

const { data, status, error, refresh } = await useAsyncData(
  'catalog:current',
  (_app, { signal }) => readPage(page.value, filter.value, signal),
  {
    timeout: 8_000,
    dedupe: 'cancel',
    getCachedData(key, nuxtApp, { cause }): CatalogPage | undefined {
      if (cause !== 'initial') return undefined;
      const entries = nuxtApp.isHydrating ? nuxtApp.payload.data : nuxtApp.static.data;
      // 这里复用本应用已校验并序列化的 readPage 结果；复用载荷必须已通过契约校验（FE-API-001），
      // 未校验的外部载荷须在此复验结构后再返回，不能只核对 page/filter 就复用。
      const cached = entries[key] as CatalogPage | undefined;
      if (cached?.page === page.value && cached.filter === filter.value) return cached;
      return undefined;
    }
  }
);
watch([page, filter], () => refresh());

const visiblePage = computed(() => {
  const result = data.value;
  return status.value === 'success' &&
    result &&
    result.page === page.value &&
    result.filter === filter.value
    ? result
    : null;
});
```

## 反例

```vue
<script setup lang="ts">
import { ref } from 'vue';

const route = useRoute();

// 违规一：通用渲染 setup 顶层裸调 $fetch，服务端执行一次、浏览器水合再重发一次（Double Fetching）
const rule = await $fetch<{ id: string; title: string }>(`/api/rules/${String(route.params.id)}`);

// 违规二：同一组件复用时，既不变键也不监听或刷新。路由切到 B 后仍可能显示 A 的关联项。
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

两个对比栏需要独立保留结果，却用同一键读取同一份可变选择。右栏切到 B 并刷新时，左栏原本显示的 A 也被 B 覆盖。即使处理器一致也会出错。应当让两栏分别按各自目标分键。

```ts
const left = await useAsyncData('compare', readSelected);
const right = await useAsyncData('compare', readSelected);
selectedId.value = 'B';
await right.refresh();
// left.data 和 right.data 共享状态，不能继续独立显示 A、B。
```

## 例外与不适用条件

- **客户端事件与纯服务端 Nitro 路由使用 `$fetch`**：点击提交、搜索防抖按钮触发或 `server/api/` 内服务间调用属于 `$fetch` 的标准适用场景，不受“必须使用 `useFetch`”约束。
- **非首屏次要客户端数据**：明确不需要出现在首屏 SSR HTML 中的内容，可使用 `useFetch(..., { server: false, lazy: true })` 延迟到客户端加载，以缩短服务端 TTFB。
- **纯 SPA 模式（`ssr: false`）**：关闭 SSR 后不涉及首屏 Payload 复用。使用共享状态时仍须区分独立目标和单一当前结果。固定键配合监听刷新可用于单列表。若运行环境提供缓存，仍须按当前查询限制首次复用，并确保后续刷新执行读取。

## 检查方式与覆盖边界

- `tests/unit/doc-examples.test.ts` 提取详情处理器，复现单参调用失败与双参信号转交，核对版本说明和键策略，并实际运行固定键正例的缓存回调。旧版行为按对应源码复现。
- `scripts/verify-examples.mjs` 在 Vue 3.5.47 与 Nuxt 4.7.1 样板实测 `useFetch` 首屏水合零重复请求、请求头视角一致，以及响应头和读体超时后的重试。样板未覆盖所有业务键组合。
- 下游应并排打开独立目标，刷新其中一个，确认另一个未被覆盖。单一列表分别改页码和筛选条件，再让旧响应迟到，确认只显示当前结果。结合网络请求计数排查封装内的重复读取。
