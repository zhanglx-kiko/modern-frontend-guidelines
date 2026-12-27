# FE-TS-003 · Check nullability in the real project before asserting

**执行摘要** 用真实工程检查空值，断言必须有可核对的前提。

> v1.0.0 · 【强制】 · Check the effective configuration and source list. Verify values at runtime before dereferencing optional elements or indexed results.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/build/client-runtime/test；语言 typescript (TypeScript 6.0.3)

**场景信号** 查找 DOM 节点、读取动态索引及排查业务文件逃逸类型检查

**必读正文** 本卡未收全正文。执行或审核前必须提取[FE-TS-003 原条款](../references/02-javascript-typescript.md#fe-ts-003)的「正文规定」，逐项核对。请在 Skill 根目录运行 `node scripts/lookup.mjs --spec FE-TS-003`。

## 执行要求摘录

对可能缺失的值先分支，必要时校验实际节点类型。用外部字符串查普通对象前先判自有属性，`toString`、`constructor` 这类键会读到原型成员，空值回退拦不住。禁止用 `!`、`as` 或查询方法的泛型参数代替存在性和形状检查。异步边界后需要当前节点时，重新查询或核对挂载归属。

## 验证方法

静态检查 + 人工评审（typescript-eslint `@typescript-eslint/no-non-null-assertion`） · 部分自动覆盖（需辅以测试/人工评审）

- 用 `tsc -p tsconfig.app.json --showConfig` 核对目标文件和选项。分别放入按钮、链接、空容器，只有按钮可被禁用，另外两种须报告结构错误。

**例外** 同一文档中受模板严格保证的不变量可以集中处理。

**关联规则** [FE-TS-002](./FE-TS-002.md)、[FE-GATE-002](./FE-GATE-002.md)

按手册自动生成。例外或证据只查同一条款，读到下一条规则前停止。
