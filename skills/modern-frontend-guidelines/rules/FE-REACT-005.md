# FE-REACT-005 · Update controlled React inputs synchronously and defer expensive results separately

**执行摘要** React 受控输入同步回写，耗时结果单独更新。

> v1.0.0 · 【强制】 · Keep text values defined, use checked for checkboxes and update the owner during onChange. Defer slow views without delaying the input itself.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 React 19.x

**场景信号** 异步回填的筛选栏、受控复选框和可复用输入组件

## 正文规定

决定谁保存当前值。可编辑的受控文本框从首帧提供字符串 `value`，复选框提供布尔 `checked`，在 `onChange` 内同步接收 DOM 的新值。封装组件要把值和变更回调交给同一个拥有者。异步回填到达前若允许编辑，应按字段判断是否仍可覆盖（草稿冲突处理见 `FE-CMP-004`）。其他控件同理：`select`/`textarea` 用字符串 `value`（`select multiple` 的 `value` 是字符串数组，`input`/`select` 的 `value` 也可为 number），单选组用 `checked` 表达选中项；`file` 输入不可受控（浏览器不允许程序设置其值），只能读 `files`，清空可把 `value` 设为空串或用 `key` 重置。IME 组字口径（与 `FE-CMP-002`、`FE-VUE-001` 一致）：父级不得逐键变换输入（如 trim/大写）再回写，变换放到失焦或提交时；确需外部同步时，组件跟踪组字状态，组字期间不回写输入框，组字结束后再同步最新外部值。

把标准化、远端查重和慢列表更新从逐键回写中拆开。需要降低渲染优先级时，可让慢子树消费 `useDeferredValue` 的结果，配合能跳过重复渲染的组件边界；多个筛选参数要作为一个对象整体延迟，不能只延迟其中一个、其余同步传入，否则慢列表会拿到从未存在过的参数组合。涉及请求次数和时序时另做去抖与过期保护。

## 验证方法

静态检查 + 人工评审（ESLint `no-restricted-syntax`） · 部分自动覆盖（需辅以测试/人工评审）

- 状态拥有者是否在输入事件内更新？是否从接口默认值覆盖了用户已改动的字段？

**例外** 非受控输入交给 DOM 保存当前值，只提供初始值。

**关联规则** [FE-CMP-004](./FE-CMP-004.md)、[FE-REACT-004](./FE-REACT-004.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-ASYNC-001](./FE-ASYNC-001.md)、[FE-VUE-001](./FE-VUE-001.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-REACT-005 原条款](../references/03-components-react.md#fe-react-005)，读到下一条规则前停止。
