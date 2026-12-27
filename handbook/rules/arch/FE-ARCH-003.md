---
id: FE-ARCH-003
titleZh: 把地址、请求和页面状态的裁决分开
titleEn: Assign route, request and view decisions once
summaryEn: Give route parsing, response validation and visible state transitions explicit owners across navigation and refresh.
level: 推荐
chapter: '17'
domain: ARCH
status: active
introducedIn: '0.1.0'
scope:
  hosts:
    - browser
    - node
    - universal
  phases:
    - authoring
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 列表与详情联动、可分享筛选、跨入口返回恢复
sources:
  - key: lx-engineering-policy
    basis: 按动作明确状态归属，使直接打开、导航和浏览器历史遵循同一解释。本条为纯 LX 决策，来源登记尚无 History/URL 规范条目，补登记前不得冒充平台规范。
    boundary: 短暂的未提交搜索词可以只留在组件。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓没有通用路由分层检查器，架构取舍要结合入口与导航记录判断。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 画出地址/请求/页面状态各自的裁决方
    - 复测直接打开与刷新后状态一致
    - 复测后退恢复不触发重置写回
    - 复测旧请求失效、不覆盖当前结果
exceptions:
  allowed: true
  summary: 短暂的未提交搜索词可以只留在组件。
  conditions:
    - 全局导航与局部标签各有独立历史时要说明返回键作用范围
  approvalAndVerification: 画出谁可改写地址、谁能提交结果，排查重复请求与回写循环。
relatedRules:
  - FE-ARCH-001
  - FE-CMP-001
  - FE-API-003
  - FE-ASYNC-001
keywords:
  zh:
    - 路由
    - 页面组织
    - 请求层
    - 状态层
    - 历史回退
  en:
    - routing
    - request layer
    - view state
    - browser history
---

## 正文规定

先回答三个问题。刷新后哪些信息要保留，服务端接受哪些参数，当前结果还能否显示。路由入口解析可分享条件，领域查询把它们转为接口参数并验证响应，页面状态决定结果归属和恢复方式。视图展示状态并发出意图。

用户主动换条件时可以重置页码。处理历史回退时按目标地址恢复，不得再触发一次重置写回。敏感草稿不要进入 URL。小页面可以用同一文件中的函数完成这些职责。

## 原因与典型错误后果

监视器和请求层各自改页码，点后退就会立刻被推回第一页。把错误统一转为空数组，视图就无法区分无数据和失败。

## 正例

流程文本为设计示意、非可运行代码；地址解析函数由项目实现，旧请求失效机制按 FE-ASYNC-001 的代次守卫。

```text
从第 4 页主动改筛选 → 一次写入新条件与第 1 页 → 按新地址查询
浏览器后退 → 解析原条件与第 4 页 → 只读恢复，旧请求失效
直接打开同一地址 → 使用同一解析函数和权限检查
```

## 反例

```text
路由变化 → 页面重置页码 → 监听器重新写路由
请求封装 catch 后返回 [] → 组件显示“没有订单”
```

## 例外与不适用条件

短暂的未提交搜索词可以只留在组件。全局导航与局部标签各有独立历史时要说明返回键作用范围。

## 检查方式与覆盖边界

对同一深链比较首次打开、刷新、从详情返回和连续前进后退。检查地址、请求参数、结果归属和历史长度，另测权限变化。

本仓没有通用路由分层检查器，架构取舍要结合入口与导航记录判断。
