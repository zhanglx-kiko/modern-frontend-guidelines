---
id: FE-ENG-004
titleZh: 从最终部署清单核对环境值和源码映射
titleEn: Verify public configuration and source maps at delivery
summaryEn: Build with explicit modes, parse public settings and inspect served files as well as source map references.
level: 强制
chapter: '16'
domain: ENG
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - node
  phases:
    - authoring
    - build
    - test
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 多环境构建、同包推广与错误监控符号化
sources:
  - key: vite-env
    basis: Vite 暴露的用户环境值是字符串，模式与 NODE_ENV 分开。
    boundary: 其他构建器和服务端运行时按各自注入机制核对。
  - key: vite-sourcemap
    basis: hidden 会生成映射但省略产物中的映射注释。
    boundary: 是否公开映射取决于发布清单、缓存与访问策略。
  - key: lx-engineering-policy
    basis: 显式验证必要配置，区分构建时固化与运行时注入，按分发策略核对实物。
    boundary: 公开源码项目可以明确允许发布映射。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 需要目标流水线与静态托管的实物，类型检查不能验证 CDN 或映射访问权限。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 逐项核对公开清单与私有映射清单是否按分发策略分开
    - 核对私有映射与实际构建标识的对应关系
    - 核对旧缓存与直接访问私有映射的结果
    - 核对 sourcesContent 是否夹带未获准分发的源码
exceptions:
  allowed: true
  summary: 公开源码项目可以明确允许发布映射。
  conditions:
    - 即使源码开放，也要复查是否夹带私有路径、配置或未获准分发的源码
  approvalAndVerification: 审查构建标识、公开文件、缓存更新和符号化权限。
relatedRules:
  - FE-ENG-002
  - FE-SEC-002
  - FE-GATE-003
keywords:
  zh:
    - 环境变量
    - 源码映射
    - 生产构建
    - 产物
  en:
    - source map
    - sourcemap
    - production build
    - environment variable
---

## 正文规定

记录执行命令、模式、变量来自构建还是运行环境及其消费者。解析布尔、数字与枚举，必需值缺失或非法时明确失败。切换服务器环境不会改写已经内联的客户端常量。同包跨环境部署时检查运行时公开配置的加载顺序、缓存和版本。

按分发策略分别列出页面、分块、静态资源和 Source Map。私有映射与实际构建标识对应，留在受控符号化通道，核对公开清单、旧缓存及直接访问结果。禁止以删掉引用注释作为保密依据；另核对映射的 `sourcesContent` 是否夹带未获准分发的源码原文。

## 原因与典型错误后果

字符串 `false` 在条件判断中为真。测试环境看似关闭的支付入口，可能在生产包中意外启用。隐藏引用的映射文件也可能随整目录复制而公开。

## 正例

```ts
// 本例开关为必需项：缺失或非法即失败。可选开关应另给显式默认值分支，不得共用此函数静默兜底。
function parseFeature(value: string | undefined): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error('Invalid public feature setting');
}
// 发布作业另核公开目录与受控映射清单
```

## 反例

```ts
const enabled = Boolean('false');
// 已设置 sourcemap: 'hidden'，直接把整个输出目录作为公开资源
```

## 例外与不适用条件

公开源码项目可以明确允许发布映射。即使源码开放，也要复查是否夹带私有路径、配置或未获准分发的源码。

## 检查方式与覆盖边界

用缺值、拼写错误和显式 false 构建对照，检查实际入口。以隔离静态站点按清单提供文件，核对私有映射未下发，同时用匹配构建还原一条测试堆栈。

需要目标流水线与静态托管的实物，类型检查不能验证 CDN 或映射访问权限。
