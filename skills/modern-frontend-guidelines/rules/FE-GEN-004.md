# FE-GEN-004 · Share policies that change together

**执行摘要** 按变化原因复用逻辑，避免无意义包装。

> v1.0.1 · 【推荐】 · Extract shared decisions when callers have the same contract. Keep similar-looking policies separate if they can change independently.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 javascript/typescript (ES2022+ / TypeScript 6.0)

**场景信号** 多入口校验、共享工具和业务阈值抽取

## 正文规定

先列出调用者的输入、失败处理和规则负责人。两处都判定同一退款期限，就让两处引用同一个领域判断。头像与报表附件恰好都有大小上限，可共用字节校验，分别保留各自的限额。

新包装应解释自己承担的转换、约束或隔离职责。只有透传、改名，或必须传入页面名才能决定每一步的辅助层，优先移除或缩小。

## 验证方法

人工评审 · 仅人工评审

- 仅把报表上限调至 4 MiB，检查 3 MiB 文件在头像处仍被拒绝，在报表预览和发送处均获放行。

**例外** 第三方适配器或稳定公共入口可以刻意保持很薄。

**关联规则** [FE-GEN-002](./FE-GEN-002.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-ARCH-001](./FE-ARCH-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-GEN-004 原条款](../references/01-foundations-html-css.md#fe-gen-004)，读到下一条规则前停止。
