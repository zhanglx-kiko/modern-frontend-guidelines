---
id: FE-TEST-006
titleZh: 视觉回归基线当代码一样治理：同环境生成、逐张审、禁止在 CI 里自动更新
titleEn: Govern visual regression baselines like code
summaryEn: Generate screenshot baselines in the same environment that compares them, review every baseline change, and never auto-update snapshots in CI to make a run green.
level: 推荐
chapter: '18'
domain: TEST
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - node
    - browser
  phases:
    - test
    - delivery
  languages:
    - any
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 设计系统组件库、营销页、关键表单页的样式回归巡检
    - 改了全局样式或升级 UI 库后，想知道哪些页面长相变了
sources:
  - key: playwright-visual-comparisons
    basis: Playwright Test 用 expect(page).toHaveScreenshot() 做视觉比对，首次运行生成参考截图、后续运行与参考比对；浏览器渲染随宿主 OS、版本、设置、硬件、电源与无头模式变化，官方要求在生成基线的同一环境中运行比对；基线文件名带浏览器与平台后缀，不同浏览器与平台需要各自的基线；--update-snapshots 用于更新参考截图，threshold 定义单像素色差容忍、maxDiffPixels/maxDiffPixelRatio 定义可接受的不同像素数/比例，animations='disabled' 停用动画，mask 遮罩指定元素区域。
    boundary: Playwright 文档说明工具机制，不规定选哪些页面建基线、阈值取多少、谁审批基线变更；截图比对只能发现像素差异，不能证明交互与业务行为正确。
  - key: lx-engineering-policy
    basis: 基线变更须随代码评审逐张看图，更新范围限定在受影响用例；禁止在 CI 中自动更新基线把失败变绿；动态内容优先固定数据与时钟、其次最小范围遮罩，阈值放宽须逐例说明理由；抖动用例隔离须带期限与负责人。
    boundary: 画布、WebGL、第三方嵌入等天生不稳定的区域可遮罩或改用行为断言；探索期页面不必建基线，稳定后再纳入。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未建视觉回归基线，基线生成环境、评审流程与阈值口径须在目标项目以真实 CI 运行验收。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 故意改一处全局样式，确认对应基线用例失败且 diff 图能看出改动位置
    - 检查最近一次基线更新的评审记录：更新范围是否只含受影响用例、每张图是否有人看过
    - 在与 CI 不同的操作系统上跑同一用例，确认团队清楚基线按平台区分、不会拿本地生成的图覆盖 CI 基线
exceptions:
  allowed: true
  summary: 画布、地图、视频等像素天生不稳定的区域可遮罩或不建基线，改用行为与状态断言。
  conditions:
    - 第三方嵌入内容（广告、客服窗）无法固定时遮罩其区域，但遮罩范围须最小且被遮内容另有行为断言
    - 尚在快速改版的探索期页面可暂缓建基线，稳定后补上并记录补建时点
  approvalAndVerification: 例外区域须在用例旁注明原因，评审时确认遮罩没有把要巡检的自有界面一并遮掉。
relatedRules:
  - FE-TEST-002
  - FE-TEST-003
  - FE-TEST-005
  - FE-GATE-003
keywords:
  zh:
    - 视觉回归
    - 截图比对
    - 基线治理
    - 快照更新
    - 像素差异
  en:
    - visual regression
    - screenshot comparison
    - baseline governance
    - snapshot update
    - pixel diff
---

## 正文规定

视觉回归最容易烂尾的方式，是基线越攒越多、失败越来越频繁，最后大家形成肌肉记忆：红了就跑一遍 `--update-snapshots`，绿了就合并。这样的基线什么都拦不住，还白占评审时间。本条管的不是怎么截图，而是基线怎么治理才值得留。先说清定位：截图比对是样式巡检，补的是「长相变了没人发现」这个洞，它替代不了点击、表单、键盘这些行为断言（见 FE-TEST-002），页面能截图不等于页面能用。

1. **选值得建基线的面，别全站截图。** 优先给稳定且改坏了代价高的面建基线：设计系统组件的各状态、关键表单页、营销落地页、不同断点与主题下的布局。每个基线都要能回答「它红了说明什么坏了」；答不上来的整页截图只会制造噪声。截图前先用行为断言确认页面到了预期状态（标题可见、数据加载完），否则截到的是加载骨架屏，基线从出生就是错的。
2. **生成基线的环境就是比对的环境。** 字体渲染、抗锯齿在不同操作系统上不一样，Playwright 的基线文件名带平台后缀正是这个原因。基线在哪个环境生成，就在哪个环境比对——通常是 CI 的容器镜像。本地 macOS 上生成的图不要提交去覆盖 CI 的 Linux 基线；要在本地更新，就用与 CI 相同的容器跑。升级浏览器或 Playwright 版本后基线可能整批漂移，这类更新要单独成批、说明原因，不要混在功能改动里顺手刷掉。
3. **先把页面变确定，再谈阈值。** 动态内容按顺序处理：数据用固定夹具或拦截请求给死，时间用时钟固定（见 FE-TEST-005），语言、时区、视口写死在用例配置里，动画显式关掉（`animations: 'disabled'` 写明，不靠工具默认值），字体等加载完成再截。实在固定不了的区域（第三方头像、广告位等；相对时间先固定时钟，固定不了再遮）用 `mask` 最小范围遮罩，被遮住的内容另用行为断言覆盖，别一遮一大片把自家界面也遮没了。阈值是最后一道：`threshold` 管单像素色差容忍，`maxDiffPixels`/`maxDiffPixelRatio` 管不同像素的量，两者不是一回事。放宽阈值须逐例写明理由；把比例放到百分之几来「治抖动」，等于宣布小面积错位、文字重叠这类真问题也不用报了。
4. **基线更新是代码变更，要逐张审。** 界面有意改版时，只对受影响的用例跑 `--update-snapshots`（限定文件或用例名），更新出的图随 PR 一起评审，评审者要真的看 diff 图，而不是看文件名点头。**禁止在 CI 里自动更新基线把失败变绿**——那等于让被测对象自己批准自己。新增用例首次生成基线也要走评审：第一张图若截错了状态，后面所有比对都在跟错误对齐。基线文件进版本库，与用例同仓同审。
5. **抖动要治根，隔离要带期限。** 偶发失败先查原因：数据没固定、动画没关、字体晚到、环境不一致，多数抖动都出在这里。查不清的可以临时隔离，但要写明负责人和恢复期限，到期没恢复就删用例或降级为手动巡检，不许长期挂着「已知抖动」让所有人习惯性忽略红色。用重试把视觉用例跑绿同理：重试能掩盖真回归，视觉比对的失败应保留 diff 图供人判断。

## 原因与典型错误后果

最典型的烂尾路径：基线在各自电脑上生成，CI 上天天因字体差异报红，团队把阈值一再放宽，最后真把按钮挤出屏幕的改动也顺利通过。另一种是 CI 里加了自动更新基线的步骤，流水线永远绿，视觉回归变成生成截图的仪式。还有基线从不评审：某次更新把空白页截成了基线，之后页面真白了反而「与基线一致」。

## 正例

```ts
import { test, expect } from '@playwright/test';

// 视口、语言、时区在 playwright.config 的桌面 project 中写死，本例不重复设置
test('订单确认页在桌面视口下的长相', async ({ page }) => {
  // 时间与数据先固定，页面才有确定的长相可比
  await page.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
  await page.route('**/api/orders/42', (route) =>
    route.fulfill({ json: { id: 42, total: '128.00', status: '待支付' } })
  );
  await page.goto('/orders/42/confirm');

  // 先确认页面到了预期状态再截图：标题可见不够，还要断言数据已加载完，
  // 否则带标题的骨架屏也能成为基线；空白页同样不该有机会成为基线
  await expect(page.getByRole('heading', { name: '确认订单' })).toBeVisible();
  await expect(page.getByText('128.00')).toBeVisible();
  await expect(page.getByText('待支付')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  await expect(page).toHaveScreenshot('order-confirm-desktop.png', {
    animations: 'disabled',
    // 第三方头像固定不了才遮罩，只遮这一小块；该区域无语义锚点，故用 testId 定位并在此注明
    mask: [page.getByTestId('user-avatar')],
    // 理由：金额区抗锯齿在 CI 容器内仍有零星像素抖动，0.1% 只容忍这类噪声，
    // 小面积错位/文字重叠的差异远大于此，仍会被报出来
    maxDiffPixelRatio: 0.001
  });
});
```

更新基线时限定范围并逐张看图：

```bash
# 只更新受影响的用例，更新出的图随 PR 评审，不在 CI 里跑这条命令
npx playwright test tests/visual/order-confirm.spec.ts --update-snapshots
```

## 反例

```yaml
# CI 里自动更新基线：失败被当场改成新基线，流水线永远绿
- run: npx playwright test --update-snapshots
- run: npx playwright test
```

```ts
// 真实数据、真实时间、不关动画，再用大阈值压住抖动：
// 小面积错位和文字重叠从此都不会被报出来
await page.goto('/dashboard');
await expect(page).toHaveScreenshot({ maxDiffPixelRatio: 0.05, threshold: 0.9 });
```

## 例外与不适用条件

画布绘图、地图、视频帧、WebGL 这类像素天生不稳定的区域，可以遮罩或不建基线，改用状态与行为断言证明它工作正常。第三方嵌入（广告、客服窗）固定不了时遮罩其区域，但范围要最小。还在快速改版的探索期页面不必急着建基线，天天变的长相建了也只是天天更新；等它稳定下来再补，并记下补建时点。

## 检查方式与覆盖边界

故意改一处全局样式（如按钮内边距），对应基线用例应失败且 diff 图能指出位置；改回去应恢复绿。翻最近一次基线更新的 PR：范围是否只含受影响用例、每张 diff 是否有人看过、阈值放宽有没有写理由。在与 CI 不同的操作系统上跑同一用例，确认团队不会拿本地生成的基线覆盖 CI 的。

本仓未建视觉回归基线，生成环境一致性、评审习惯与阈值口径须在目标项目以真实 CI 运行验收；本条以 Playwright 为例，其他截图工具的等价机制按同一治理口径套用。
