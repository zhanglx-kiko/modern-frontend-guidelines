---
id: FE-ENG-003
titleZh: 按实际安装边界评估依赖和升级
titleEn: Evaluate dependencies at their installation boundary
summaryEn: Compare the existing solution, support window, peer constraints, licensing and rollback before changing a lockfile.
level: 推荐
chapter: '16'
domain: ENG
status: active
introducedIn: 0.1.0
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
    - 新引入日期库、UI 套件、构建插件或升级框架
sources:
  - key: node-releases
    basis: Node 的生产支持周期应按发布表核对。
    boundary: 不按版本奇偶推断所有未来发布的维护期限。
  - key: npm-cli-ci
    basis: npm ci 根据现有清单与锁安装。
    boundary: 安装成功不能证明运行兼容或分发许可。
  - key: lx-engineering-policy
    basis: 新增依赖前核对维护和退出成本，在实际消费者验证升级。
    boundary: 独立工具实验可先在隔离环境比较候选。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓锁对账只能验证仓内清单，项目取舍、维护状态和许可需单独审查。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 逐项解释锁文件变更与许可处置，核实有可恢复的构建组合。
exceptions:
  allowed: true
  summary: 独立工具实验可先在隔离环境比较候选。
  conditions:
    - 进入正式依赖树前仍需核对来源、支持与许可
  approvalAndVerification: 逐项解释锁文件变更与许可处置，核实有可恢复的构建组合。
relatedRules:
  - FE-ENG-001
  - FE-SEC-006
  - FE-ARCH-001
keywords:
  zh:
    - 依赖治理
    - 许可证
    - 升级
    - 锁文件
  en:
    - dependency review
    - license
    - peer dependencies
    - upgrade
---

## 正文规定

写出要解决的缺口，先试现有平台能力、共享工具和已装包。比较候选的官方来源、维护和安全公告、运行时与同伴依赖、安装脚本、传递依赖、增量包体及许可义务。区分仅用于构建的工具和随产物交付的代码、图标与字体。

升级时定位锁文件归属，检查直接和传递变动。把必需的配套升级放在一起，隔开无关格式化。保存可恢复的已知可用组合，按变更说明验证实际入口和产物。遇到许可或支持范围不清，列明待核项再决定能否分发。

## 原因与典型错误后果

开发机沿用旧依赖可能掩盖干净安装的冲突。一个只用来格式化日期的包也可能带入多套语言资源，改变时区处理并增加分发义务。

## 正例

```text
需求：在已有金额栏按语言显示币种
试验：复用项目格式化器，核对零值、负数、不同小数位
决定：保留现有依赖。若新增离线汇率需求，单独评估数据来源和许可
```

## 反例

```text
需求：金额栏补币种
操作：引入整套 UI 库，顺带升级框架，重新解析所有子项目锁
依据：本机能打开首页
```

## 例外与不适用条件

独立工具实验可先在隔离环境比较候选。进入正式依赖树前仍需核对来源、支持与许可。

## 检查方式与覆盖边界

从空安装目录按目标锁安装，核对新增包、同伴依赖和静态资源，再用同一组边界数据对照开发与生产构建。模拟撤回后重跑入口。

本仓锁对账只能验证仓内清单，项目取舍、维护状态和许可需单独审查。
