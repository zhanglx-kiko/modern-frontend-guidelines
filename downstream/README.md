# 下游检查器配置包

复制本目录文件到业务项目根目录，按框架删减不需要的 ESLint 段（React/Vue）。
版本基线与手册一致：ESLint 10.17、typescript-eslint 8.76、Stylelint 18.2、Prettier 3.10、eslint-plugin-react-hooks 7.1、eslint-plugin-vue 10.13。
`tsconfig.base.json` 供项目 `tsconfig.json` 以 `extends` 引用；ESLint 类型感知规则要求项目存在 `tsconfig.json` 且包含被检文件。
覆盖的正式规则（与根仓同口径，均为切片覆盖，漏检面见手册各条 coverageSummary）：FE-JS-001、FE-JS-002、FE-TS-001、FE-TS-002、FE-TS-003、FE-REACT-002、FE-REACT-003、FE-VUE-001、FE-CSS-001、FE-CSS-002、FE-HTML-001、FE-HTML-002、FE-HTML-004、FE-HTML-005、FE-A11Y-001、FE-SEC-001、FE-SEC-002、FE-CMP-003、FE-VUE-003、FE-TEST-002、FE-AGT-003、FE-PERF-003、FE-ENG-001。其中 FE-TS-003 与 FE-PERF-003 只开应用源码、测试文件关掉；FE-PERF-003 的本地规则在 `eslint-rules/`，FE-ENG-001 用 `node check-engines-lockfile.mjs .` 查 engines、锁文件与强装参数。其余规则仍以人工评审与测试为主，见门禁矩阵。
