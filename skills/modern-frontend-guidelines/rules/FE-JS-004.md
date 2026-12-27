# FE-JS-004 · Bound how many tasks start at once; do not start everything then group the waiting

**执行摘要** 限制同时启动的任务数，别先全部启动再分组等待。

> v1.0.0 · 【推荐】 · Start work in bounded groups, storing functions or inputs until their turn. Grouping already-started tasks does not lower the starting peak. Yielding the main thread is covered by FE-PERF-006.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 浏览器批量加载预览、批量请求与可取消计算的并发上限

## 正文规定

对大批量任务，根据服务容量和实测资源开销限制同时启动数。保存待执行函数或输入，轮到时再调用。已启动全部请求后再分组等待，无法降低启动峰值。

单任务太长、需要让出主线程是另一回事，见 `FE-PERF-006`；分批请求（并发上限）与让出主线程（单任务切片）解决不同问题，不能根据其中一个推断另一个已解决。

## 验证方法

人工评审 · 仅人工评审

- 给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。

**例外** 少量独立请求可直接并发。

**关联规则** [FE-JS-002](./FE-JS-002.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-PERF-006](./FE-PERF-006.md)、[FE-JS-009](./FE-JS-009.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-004 原条款](../references/02-javascript-typescript.md#fe-js-004)，读到下一条规则前停止。
