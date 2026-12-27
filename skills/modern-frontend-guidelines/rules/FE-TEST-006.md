# FE-TEST-006 · Govern visual regression baselines like code

**执行摘要** 视觉回归基线当代码一样治理：同环境生成、逐张审、禁止在 CI 里自动更新。

> v1.0.0 · 【推荐】 · Generate screenshot baselines in the same environment that compares them, review every baseline change, and never auto-update snapshots in CI to make a run green.

**适用** 宿主 node/browser；阶段 test/delivery；语言 any

**场景信号** 设计系统组件库、营销页、关键表单页的样式回归巡检；改了全局样式或升级 UI 库后，想知道哪些页面长相变了

**摘录未收全** 以上内容只是执行要求摘录。判断偏离、例外或适用边界时，请打开[FE-TEST-006 原条款](../references/10-testing-ai-gates.md#fe-test-006)，不要仅凭本卡摘录作出结论。

## 执行要求摘录

视觉回归最容易烂尾的方式，是基线越攒越多、失败越来越频繁，最后大家形成肌肉记忆：红了就跑一遍 `--update-snapshots`，绿了就合并。这样的基线什么都拦不住，还白占评审时间。本条管的不是怎么截图，而是基线怎么治理才值得留。先说清定位：截图比对是样式巡检，补的是「长相变了没人发现」这个洞，它替代不了点击、表单、键盘这些行为断言（见 FE-TEST-002），页面能截图不等于页面能用。

## 验证方法

人工评审 · 仅人工评审

- 故意改一处全局样式，确认对应基线用例失败且 diff 图能看出改动位置
- 检查最近一次基线更新的评审记录：更新范围是否只含受影响用例、每张图是否有人看过
- 在与 CI 不同的操作系统上跑同一用例，确认团队清楚基线按平台区分、不会拿本地生成的图覆盖 CI 基线

**例外** 画布、地图、视频等像素天生不稳定的区域可遮罩或不建基线，改用行为与状态断言。

**关联规则** [FE-TEST-002](./FE-TEST-002.md)、[FE-TEST-003](./FE-TEST-003.md)、[FE-TEST-005](./FE-TEST-005.md)、[FE-GATE-003](./FE-GATE-003.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TEST-006 原条款](../references/10-testing-ai-gates.md#fe-test-006)，读到下一条规则前停止。
