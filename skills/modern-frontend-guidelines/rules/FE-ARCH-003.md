# FE-ARCH-003 · Assign route, request and view decisions once

**执行摘要** 把地址、请求和页面状态的裁决分开。

> v1.0.1 · 【推荐】 · Give route parsing, response validation and visible state transitions explicit owners across navigation and refresh.

**适用** 宿主 browser/node/universal；阶段 authoring；语言 any

**场景信号** 列表与详情联动、可分享筛选、跨入口返回恢复

## 正文规定

先回答三个问题。刷新后哪些信息要保留，服务端接受哪些参数，当前结果还能否显示。路由入口解析可分享条件，领域查询把它们转为接口参数并验证响应，页面状态决定结果归属和恢复方式。视图展示状态并发出意图。

用户主动换条件时可以重置页码。处理历史回退时按目标地址恢复，不得再触发一次重置写回。敏感草稿不要进入 URL。小页面可以用同一文件中的函数完成这些职责。

## 验证方法

人工评审 · 仅人工评审

- 画出地址/请求/页面状态各自的裁决方
- 复测直接打开与刷新后状态一致
- 复测后退恢复不触发重置写回

**例外** 短暂的未提交搜索词可以只留在组件。

**关联规则** [FE-ARCH-001](./FE-ARCH-001.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-API-003](./FE-API-003.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ARCH-003 原条款](../references/09-engineering-architecture.md#fe-arch-003)，读到下一条规则前停止。
