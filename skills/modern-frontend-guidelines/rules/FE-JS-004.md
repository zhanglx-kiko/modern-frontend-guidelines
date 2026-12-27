# FE-JS-004 · Bound concurrency and plan when to yield

**执行摘要** 按任务边界控制并发，别用微任务等待画面刷新。

> v1.0.0 · 【推荐】 · Start work in bounded groups. Awaiting an already fulfilled promise resumes in a microtask and does not guarantee a paint or an opportunity for input.

**适用** 宿主 browser；阶段 authoring/client-runtime/test；语言 javascript/typescript (ES2022+)

**场景信号** 浏览器批量加载预览、生成本地摘要和可取消计算

## 正文规定

对大批量任务，根据服务容量和实测资源开销限制同时启动数。保存待执行函数或输入，轮到时再调用。已启动全部请求后再分组等待，无法降低启动峰值。

需要响应输入时，将重计算移到合适的 Worker，或按时间预算分成多个任务并在片间真正让出主线程。`await Promise.resolve()` 不是让出：微任务检查点会持续清空队列，连续微任务可推迟渲染与输入处理。合规让出手段按语义选择并先做可用性探测：`scheduler.yield()`（可用时优先，续跑保持任务优先级语义；Safari 尚未实现，靠探测退回）；`setTimeout(0)` 让出到宏任务（有嵌套钳制延迟）；`MessageChannel` 让出到宏任务且无钳制，但需管理端口生命周期；`requestAnimationFrame` 只保证在下一次绘制前回调，回调内同步重活仍会推迟该帧绘制，不能当作让出。分批请求（并发上限）与让出主线程（单任务切片）解决不同问题，不能根据其中一个推断另一个已解决。

## 验证方法

人工评审 · 仅人工评审

- 给出五项、上限二，先暂停首批任务，确认仅两项启动。拒绝一项并完成另一项，再检查后续批次与五项结果。另用大量同步命中测量输入延迟。

**例外** 少量独立请求可直接并发。

**关联规则** [FE-JS-002](./FE-JS-002.md)、[FE-PERF-002](./FE-PERF-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-JS-004 原条款](../references/02-javascript-typescript.md#fe-js-004)，读到下一条规则前停止。
