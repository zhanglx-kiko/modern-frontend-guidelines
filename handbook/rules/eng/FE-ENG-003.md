---
id: FE-ENG-003
titleZh: 按实际安装边界评估依赖和升级
titleEn: Evaluate dependencies at their installation boundary
summaryEn: Compare the existing solution, support window, peer constraints, licensing and rollback before changing a lockfile, and verify framework package-import aliases (such as SvelteKit 3 #lib) in the actual project configuration.
level: 推荐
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
    - 新引入日期库、UI 套件、构建插件或升级框架
    - 框架升级后导入别名变化（如 SvelteKit 3 移除默认 $lib）
sources:
  - key: node-releases
    basis: Node 的生产支持周期应按发布表核对。
    boundary: 不按版本奇偶推断所有未来发布的维护期限。
  - key: npm-cli-ci
    basis: npm ci 根据现有清单与锁安装。
    boundary: 安装成功不能证明运行兼容或分发许可。
  - key: sveltekit-package-imports
    basis: 'SvelteKit 3 已移除旧版默认 $lib 别名，未另配别名时导入将报 module_removed_lib。可用显式相对路径或在 package.json 配置子路径映射（"#lib/*": "./src/lib/*"）。'
    boundary: '适用于 SvelteKit 3.x；若未在 package.json 显式配置 imports，严禁假定 #lib 可直接使用；存量 SvelteKit 2 工程升级前须参考官方迁移指南。'
  - key: lx-engineering-policy
    basis: 本条为依赖治理主条（FE-ENG-002 只保留引用）：新增依赖前核对维护和退出成本，在实际消费者验证升级。许可、安装脚本、维护状态等要求为 LX 工程决策，来源登记尚无许可/供应链类条目，补登记前不得冒充外部规范。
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
    - 核对必要性：现有平台能力/已装包为何不够，候选的官方来源与可替代性
    - 核对许可与分发：许可证类型、传递依赖许可、随产物交付的代码/图标/字体义务
    - 核对维护与安全：维护活跃度、安全公告响应、安装脚本、运行时与同伴依赖
    - 核对影响与退出：传递依赖深度、增量包体、锁文件 diff 逐项解释、可恢复的已知可用组合
    - 核对框架导入别名：SvelteKit 3 路由与工具模块是否采用有效相对路径或已在 package.json 配置的 #lib 映射，未残留已移除的 $lib 默认导入，导入带文件扩展名
exceptions:
  allowed: true
  summary: 独立工具实验可先在隔离环境比较候选。
  conditions:
    - 进入正式依赖树前仍需核对来源、支持与许可
  approvalAndVerification: 按评估记录逐项核对必要性、许可、维护、安装脚本与锁文件变更，核实有可恢复的构建组合。
relatedRules:
  - FE-ENG-001
  - FE-ENG-002
  - FE-SEC-006
  - FE-ARCH-001
  - FE-SSR-004
keywords:
  zh:
    - 依赖治理
    - 许可证
    - 升级
    - 锁文件
    - 导入别名
    - package imports
  en:
    - dependency review
    - license
    - peer dependencies
    - upgrade
    - package imports
    - import alias
---

## 正文规定

写出要解决的缺口，先试现有平台能力、共享工具和已装包。比较候选的官方来源、维护和安全公告、运行时与同伴依赖、安装脚本、传递依赖、增量包体及许可义务。区分仅用于构建的工具和随产物交付的代码、图标与字体。

升级时定位锁文件归属，检查直接和传递变动。框架升级还要核对导入别名这类工具链配置：SvelteKit 3.x 不再默认提供 `$lib`，未另配别名时继续导入会触发 `module_removed_lib`；可使用相对路径，或确认 `package.json` 已含 `"imports": { "#lib/*": "./src/lib/*" }` 后使用 `#lib/*`，且导入必须带文件扩展名、源文件是 `.ts` 也写 `.js`（如 `#lib/server/rules-service.js`）——省掉扩展名时 `vite build` 能过、`svelte-check` 会报找不到模块。脚手架可代为配置，不能假定所有项目都有映射。把必需的配套升级放在一起，隔开无关格式化。保存可恢复的已知可用组合，按变更说明验证实际入口和产物。遇到许可或支持范围不清，列明待核项再决定能否分发。

## 原因与典型错误后果

开发机沿用旧依赖可能掩盖干净安装的冲突；假定脚手架已配好导入别名，换个项目就整片导入失败。一个只用来格式化日期的包也可能带入多套语言资源，改变时区处理并增加分发义务。

## 正例

```text
依赖评估记录（可填写模板，新增/升级时逐项留痕；「试验」行仅在实际试过候选时填，决定保留现有依赖且未试验时写明未试验，不要照填对照通过）
需求与缺口：已有金额栏按语言显示币种；现有格式化器缺离线汇率
候选与来源：<包名@版本 / 官方仓库>；替代方案：复用现有格式化器
许可：<许可证>，传递依赖许可 <清单>，随产物分发义务 <结论>
维护与安全：最近发布 <日期>，安全公告响应 <记录>，安装脚本 <有/无及内容>
影响：传递依赖新增 <n> 个，增量包体 <KB>，同伴依赖 <范围>，锁文件 diff <链接>
试验（仅引入/升级分支填）：零值、负数、不同小数位对照通过；干净安装零冲突
决定：保留现有依赖。若新增离线汇率需求，单独评估数据来源和许可
退出：撤回方式与可恢复的已知可用组合 <说明>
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
