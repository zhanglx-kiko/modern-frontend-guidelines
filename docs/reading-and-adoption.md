# 阅读路线、图示与渐进采用路径

本手册共 122 条规则，不需要通读。按角色选一条限时路线，规则编号可在完整手册或站点中直接检索跳转（锚点形如 `#fe-gen-001`）。

## 限时阅读路线

### 新人入门（约 4 小时）

`FE-GEN-001`、`FE-GEN-003`、`FE-HTML-001`、`FE-HTML-002`、`FE-CSS-001`、`FE-CSS-002`、`FE-JS-001`、`FE-JS-002`、`FE-TS-001`、`FE-TS-002`、`FE-CMP-001`、`FE-CMP-003`、`FE-A11Y-001`、`FE-A11Y-002`、`FE-API-001`、`FE-API-002`、`FE-ASYNC-001`。读完能避开最常见的空值覆盖、语义缺失、竞态与重复提交问题。

### 单框架团队（约 2 小时）

先读新人路线中的通用条目，再读本框架域全部规则（React 读 `FE-REACT-001`～`FE-REACT-006`，Vue 读 `FE-VUE-001`～`FE-VUE-005`，Angular 读 `FE-ANG-001`～`FE-ANG-005`，Svelte 读 `FE-SVELTE-001`～`FE-SVELTE-005`），最后读对应元框架条目：Next.js 读 `FE-SSR-002`，Nuxt 读 `FE-SSR-003`，SvelteKit 读 `FE-SSR-004`。

### 审核者（约 3 小时）

`FE-GATE-001`～`FE-GATE-003`、`FE-AGT-001`、`FE-AGT-002`、`FE-SEC-001`～`FE-SEC-006`、`FE-API-001`、`FE-API-002`、`FE-API-006`、`FE-A11Y-001`、`FE-A11Y-002`、`FE-A11Y-005`、`FE-TEST-002`。

### 技术负责人（约 90 分钟）

`FE-ARCH-001`～`FE-ARCH-004`、`FE-ENG-001`～`FE-ENG-004`、`FE-GATE-001`～`FE-GATE-003`、`FE-PERF-001`、`FE-SEC-001`、`FE-AGT-001`。

## 图示

### 焦点流转（弹窗）

```mermaid
flowchart LR
  A[触发元素] -->|打开弹窗| B[初始焦点: 取消或首个可操作元素]
  B -->|Tab 循环| B
  B -->|Esc 或关闭| C{触发元素仍在?}
  C -->|是| A
  C -->|否| D[聚焦列表标题或最近地标]
```

### 弹窗层级

```mermaid
flowchart TB
  L0[页面内容 inert] --> L1[遮罩] --> L2[弹窗 role=dialog aria-modal] --> L3[弹窗内菜单或提示]
```

### SSR 水合时序

```mermaid
sequenceDiagram
  participant S as Server
  participant B as Browser
  S->>B: HTML 与序列化数据
  B->>B: 渲染首屏（与服务端一致）
  B->>B: 水合绑定事件
  Note over B: 水合前交互需排队或禁用，避免双发请求
```

### 请求竞态

```mermaid
sequenceDiagram
  participant U as UI
  participant A as 请求 A（旧）
  participant B as 请求 B（新）
  U->>A: 发出 A，代次=1
  U->>B: 发出 B，代次=2
  B-->>U: B 先回，代次匹配，提交
  A-->>U: A 迟到，代次不匹配，丢弃
```

### 窄视口重排

```mermaid
flowchart LR
  W[320px 视口] --> C{整页横向溢出?}
  C -->|宽表或代码| S[局部 overflow-x: auto]
  C -->|长词| O[overflow-wrap: anywhere]
  C -->|固定宽| M[min-width: 0 或 minmax(0, 1fr)]
```

### 状态归属决策

```mermaid
flowchart TD
  Q{状态来源?} -->|服务端| S[服务端缓存与失效策略]
  Q -->|URL 可分享| U[URL 参数]
  Q -->|单组件| L[本地 state]
  Q -->|跨组件共享| G[提升、上下文或 store，先证明必要]
```

## 渐进采用路径（存量项目）

1. **第 1 周先上红线**：注入类安全规则（`FE-SEC-001`）、非幂等请求（`FE-API-002`）、请求竞态（`FE-ASYNC-001`）、键盘可达（`FE-A11Y-001`）；新代码禁止新增无理由 `any`（`FE-TS-002`）。
2. **第 2～4 周接入检查器**：下游配置包进 CI，先 warn 后 error；强制规则对新代码全量生效，老代码登记 grandfather 清单（文件、规则 ID、到期日、负责人）。
3. **例外审批**：强制规则例外必须记录规则 ID、范围、理由、补偿措施、到期日与批准人；到期未续自动失效。
4. **度量**：例外数量、grandfather 到期率、检查器命中趋势、高影响任务返工率，月度复盘。
