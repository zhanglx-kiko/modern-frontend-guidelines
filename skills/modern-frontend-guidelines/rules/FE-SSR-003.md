# FE-SSR-003 · Use useFetch or useAsyncData with deterministic keys in Nuxt 4 universal rendering to reuse SSR payloads

**执行摘要** Nuxt 4 通用渲染页面使用 useFetch / useAsyncData 复用 SSR Payload 避免重复请求。

> v1.0.1 · 【强制】 · Reuse SSR data across hydration in Nuxt 4. Give independent results distinct keys. A single current list can use a fixed key. Reuse matching payload on initial load only and refresh the existing instance when inputs change. The useAsyncData signal and timeout example requires Nuxt 4.2.0 or later.

**适用** 宿主 browser/node/universal；阶段 authoring/ssr/hydration/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Vue 3.5+；元框架 Nuxt 4.x

**场景信号** Nuxt 4 通用渲染（Universal SSR + Hydration）页面首屏数据预取与 Payload 复用；准确区分 setup 首屏加载（useFetch / useAsyncData）与交互事件请求（$fetch）

**必读正文** 原条款另有列表要求。执行或审核前必须提取[FE-SSR-003 原条款](../references/05-ssr-meta-frameworks.md#fe-ssr-003)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-SSR-003`。

## 执行要求摘录

在 Nuxt 4 通用渲染页面的 `setup` 中获取首屏数据时，用 `useFetch` 或 `useAsyncData` 将结果交给水合阶段复用。不要在两端都会执行的顶层裸调 `$fetch`。请求处理器应只读取数据，返回有意义且可序列化的值。无匹配记录可返回空列表，避免用 `undefined` 代表加载成功。

## 验证方法

单元测试 + 浏览器测试 + 人工评审 · 部分自动覆盖（需辅以测试/人工评审）

- 核对通用渲染页面的 &lt;script setup&gt; 顶层是否存在直接 await $fetch(...) 导致服务端渲染与客户端水合双发同一请求
- 独立结果是否按所有影响结果的公开参数分键？单列表使用固定键时，是否监听全部相关参数并刷新，拒绝迟到结果？
- 从另一条路由进入预渲染页时，固定键是否只复用匹配当前查询的首次载荷？分别改页码和筛选，核对每次新请求、最终结果和失败重试。

**例外** 客户端交互事件回调、纯服务端 Nitro 路由以及显式配置 ssr: false 的纯客户端局部获取场景应按规则选用 $fetch 或 client-only 选项，不属于违规。

**关联规则** [FE-SSR-001](./FE-SSR-001.md)、[FE-SSR-008](./FE-SSR-008.md)、[FE-VUE-002](./FE-VUE-002.md)、[FE-API-001](./FE-API-001.md)、[FE-API-002](./FE-API-002.md)、[FE-SSR-007](./FE-SSR-007.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
