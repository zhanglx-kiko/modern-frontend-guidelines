# 下游检查器配置包

从手册的 [v1.0.0 源码包](https://github.com/zhanglx-kiko/modern-frontend-guidelines/releases/tag/v1.0.0) 取本目录。先在业务项目的独立分支试用，保留团队已有的配置、门禁和锁文件。只需要人工评审或 AI 指引时，可直接看场景指南或源码包里的 `ai/README.md`。

## 在现有 Vue 3 + TypeScript 项目试跑

以下示例使用 Node.js `^24.15.0`、npm 11 和 Vue 3.5。先核对现有版本。已有兼容依赖可复用，使用其他包管理器的项目沿用原工具与锁文件。若有 peer 依赖冲突，先解决版本约束再安装。

1. 在业务包根目录安装缺少的开发依赖。下面列出手册验证过的一组版本，执行前从命令中删去已有且兼容的包，避免改写现有版本约束。

   ```bash
   npm install --save-dev --save-exact eslint@10.17.0 @eslint/js@10.0.1 globals@17.15.0 typescript@6.0.3 typescript-eslint@8.76.0 eslint-plugin-vue@10.13.0 vue-eslint-parser@10.5.1
   ```

2. 把本目录的 [eslint.config.mjs](./eslint.config.mjs) 复制到业务包根目录，试跑时命名为 `eslint.handbook.mjs`。把 [eslint-rules/](./eslint-rules/) 下三个文件按原相对路径一起带上。若有同名文件，另选目录并同步修改本地导入。
3. 在副本的默认导出数组中，按注释删掉整个 React 段、Angular 段和 Svelte 段，保留公共段、测试段、Vue 段和末尾的 `];`。同时删去顶部的 `reactHooks`、`angular` 和 `svelte` 三条导入。保留 `vue` 与 `vueParser`。
4. 确认 `parserOptions.project` 指向收录待检 `.ts` 和 `.tsx` 的实际配置。默认使用同目录的 `./tsconfig.json`。如果根配置只列项目引用，改为对应的应用和测试配置路径。可按需合并 [tsconfig.base.json](./tsconfig.base.json) 或用 `extends` 引用。模板中的 `.vue` 使用 Vue 解析器检查模板和脚本，默认不运行上述 TS 类型感知规则。继续执行项目自己的 Vue 类型检查。
5. 在业务包根目录用真实源码路径试跑。将下面两个文件名换成项目中已有的文件。

   ```bash
   npx eslint -c eslint.handbook.mjs --print-config src/App.vue
   npx eslint -c eslint.handbook.mjs src/App.vue src/main.ts
   ```

   核对 Vue 规则已加载。在临时 `.vue` 模板中写 `<img src="/art.png">`，应收到 `vue/no-restricted-syntax` 的错误，消息含 `FE-HTML-004`。装饰图加上 `alt=""` 后该诊断消失。在纳入项目的 `.ts` 文件中写 `export type Sample = any`，应收到 `@typescript-eslint/no-explicit-any` 的错误。忽略文件提示、解析错误或路径未命中都需要先排查。

6. 模板中多项检查默认是 `error`。先记录存量，再把选定的配置合并到原 ESLint 配置。后面的同名规则可能覆盖前面的选项，尤其要核对 `no-restricted-syntax` 的选择器。用合并后的常规命令重跑正反例和已有门禁。只对新增检查安排观察期，保留原有错误级别。若需撤回，回退这次独立接入的配置与依赖变更，按恢复后的锁文件重新安装并复验原有门禁。

### 特定例外

- `scripts/` 与常见工具配置文件通过单独的 `nodeFiles` 匹配获得 Node.js 全局变量。浏览器应用源码仍不会因此把 `process` 等 Node.js 名称视为有效全局变量。项目使用其他脚本目录或配置文件命名时，应相应调整该匹配列表。
- `@typescript-eslint/only-throw-error` 仍检查普通异常。TanStack Router 的 `Redirect` 与 `NotFoundError` 是导航控制流值，配置只按其官方类型名和 `@tanstack/router-core` 包名放行。
- FE-AGT-003 会检查测试中的空事件处理器。只有确属测试桩的空回调才在对应行添加 `// eslint-disable-next-line no-restricted-syntax -- intentional no-op test stub`，并保留其他限制检查。

## 其他框架和工具

- 各框架只保留所需的配置段及对应导入。React 使用 `eslint-plugin-react-hooks` 7.1。React 段默认匹配所有 `.tsx`，混合工程把该段的 `**/*.tsx` 收窄到 React 目录，避免 Vue TSX 被要求提供 `onChange`。去掉 Vue 段时同时删除 `vue` 和 `vueParser` 导入。
- Angular 使用 `angular-eslint` 22.8，按项目调整 `src/` 路径和组件前缀。Svelte 使用 `eslint-plugin-svelte` 3.24。框架编译器、类型检查和构建继续沿用各项目工具链。
- 按需合并 [Stylelint 配置](./stylelint.config.mjs) 和 [Prettier 配置](./prettier.config.mjs)，对应版本为 Stylelint 18.2、Prettier 3.10。
- 在包含项目清单与锁文件的根目录执行 `node check-engines-lockfile.mjs .`。[脚本](./check-engines-lockfile.mjs)只检查 `engines.node` 声明及部分无上限写法、单一锁文件和脚本中的强装参数。运行时版本、依赖兼容性与干净安装仍需另验。

## 覆盖边界

完整配置包覆盖 36 条正式规则（按 `ruleKey` 去重后共 54 个检查器键，与根仓同口径，均为切片覆盖，漏检面见手册各条 `coverageSummary`）：FE-JS-001、FE-JS-002、FE-JS-005、FE-JS-006、FE-JS-008、FE-JS-009、FE-TS-001、FE-TS-002、FE-TS-003、FE-GEN-001、FE-REACT-001、FE-REACT-002、FE-REACT-003、FE-REACT-005、FE-REACT-007、FE-VUE-001、FE-VUE-003、FE-CMP-003、FE-CSS-001、FE-CSS-002、FE-CSS-008、FE-HTML-001、FE-HTML-002、FE-HTML-004、FE-HTML-005、FE-A11Y-001、FE-SEC-001、FE-SEC-002、FE-SEC-004、FE-SEC-008、FE-API-002、FE-AGT-003、FE-TEST-002、FE-PERF-003、FE-SVELTE-003、FE-ENG-001。

匹配测试段的 JS、MJS、TS 和 TSX 文件关闭 FE-TS-003、FE-PERF-003、双重断言选择器、eval 族、only-throw-error、switch-exhaustiveness-check、no-unsafe-\*。

默认以警告提示的检查包括 FE-GEN-001、FE-REACT-003、FE-SEC-008、FE-CMP-003 下标 key、FE-TS-002 的 no-unsafe-\*、FE-CSS-008。裁剪后按真实命中范围验收，未覆盖的行为依靠评审和测试。
