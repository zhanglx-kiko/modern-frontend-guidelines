# FE-HTML-004 · Provide alternatives that preserve the purpose of media

**执行摘要** 按图片用途和媒体内容提供等价信息。

> v1.0.1 · 【强制】 · Describe the action of an image-only link, omit redundant narration for decoration, and expose data and speech in usable alternatives.

**适用** 宿主 browser/universal；阶段 authoring/ssr/client-runtime/test；语言 html/javascript/typescript (HTML Living Standard)

**场景信号** 图标操作、订单图表、商品图片和教学媒体

## 正文规定

图片承担信息或独立操作时，替代内容必须传达同等信息或操作目的。已有完整可见名称的链接里，纯装饰图片用 `alt=""`。图片是唯一入口时，给出链接目的。图表提供结论和可取得的底层数据，不堆砌所有坐标。alt 写结论、figcaption 写数据就行，别把同一句写两遍，读屏会连着念两遍。

按媒体类型和目标等级提供替代方式。含必要语音的预录同步视频要有同步字幕（1.2.2），包含影响理解的非语音信息；直播同步媒体按 1.2.4（AA）提供实时字幕。仅靠画面传达的步骤补充描述，预录视频画面信息音轨没讲清时按 1.2.5（AA）补音频描述或等价的媒体替代（如含画面步骤的文字版），不能只靠字幕。纯音频提供等价文字。

## 验证方法

静态检查 + 人工评审（ESLint `no-restricted-syntax`、eslint-plugin-vue `vue/no-restricted-syntax`、angular-eslint `@angular-eslint/template/alt-text`） · 部分自动覆盖（需辅以测试/人工评审）

- 关闭图片后定位报表链接，读取各月数据。静音播放并开启字幕，再仅听音轨，确认关键操作与异常提示仍可理解。

**例外** 装饰性插图无需口述。

**关联规则** [FE-HTML-002](./FE-HTML-002.md)、[FE-A11Y-001](./FE-A11Y-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-HTML-004 原条款](../references/01-foundations-html-css.md#fe-html-004)，读到下一条规则前停止。
