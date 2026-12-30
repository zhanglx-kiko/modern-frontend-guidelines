# FE-VUE-004 · Initialize named Vue models in the parent

**执行摘要** Vue 命名模型由父级初始化，保持回填、清空与提交一致。

> v1.0.1 · 【推荐】 · Match the v-model argument to the prop and update event. Avoid child-only defaults when the parent can still hold an undefined value.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript/javascript (TypeScript 6.0 / ES2022+)；框架 Vue 3.5.x

**场景信号** 新增和编辑共用的筛选栏、商品编码或邮编输入

## 正文规定

希望输入和父表单逐次同步时，在父级给每个命名模型一个符合契约的初始值。子级用同名 `defineModel`，或显式声明同名 prop 与 `update:` 事件。邮编、货号等含前导零的标识按字符串编辑。清空时传回约定的空值，转换为接口表示的工作留给提交层。

需要先预览再确认的控件应独立保存临时输入，用明确的确认事件提交。不要把整条记录做双向绑定再直接改嵌套字段。受控值/初始值/草稿的跨框架口径见 `FE-CMP-004`，本条的默认值脱节是其 Vue 形态。

修饰符不要想当然：原生元素上 `.trim` / `.number` / `.lazy` 由 Vue 自动应用；写在组件上（如 `v-model:code.trim`）时，修饰符只被递交到子级——`defineModel` 的第二个返回值即修饰符对象（如 `const [code, codeModifiers] = defineModel('code', { set: (v) => (codeModifiers.trim ? v.trim() : v) })`），子级不实现就不会生效；`.lazy` 在组件上也不会自动把同步时机改成 `change`，何时 emit 由子级决定。组件契约里写明支持哪些修饰符，不支持的不要让父级误以为已生效。

## 验证方法

人工评审 · 仅人工评审

- 首次不编辑直接提交与清空后提交的父级值分别是什么？

**例外** 组件自有的临时输入可另存，明确确认后才回传。

**关联规则** [FE-VUE-001](./FE-VUE-001.md)、[FE-UX-002](./FE-UX-002.md)、[FE-CMP-002](./FE-CMP-002.md)、[FE-CMP-004](./FE-CMP-004.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-VUE-004 原条款](../references/04-vue-angular-svelte.md#fe-vue-004)，读到下一条规则前停止。
