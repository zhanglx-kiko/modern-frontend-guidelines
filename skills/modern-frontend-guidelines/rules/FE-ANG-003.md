# FE-ANG-003 · Track Angular @for views by row identity and reset editors explicitly

**执行摘要** Angular 的 @for 按行身份跟踪，显式处理编辑器重置。

> v1.0.1 · 【推荐】 · Track an immutable, unique line ID. Do not rely on mutating a tracked property to recreate a child editor.

**适用** 宿主 browser/universal；阶段 authoring/client-runtime；语言 typescript (TypeScript 6.0 / ES2022+)；框架 Angular 22.x

**场景信号** 订单明细中多行属于同一商品，允许重排、复制与服务端回填

## 正文规定

用 `@for` 渲染动态明细时，为每条明细提供唯一且稳定的跟踪字段。同一商品可以有多条记录，不能把商品编号当作行号。新建行在加入草稿时分配一次本地键，服务端回填的持久 ID 存在另一字段，复制行则分配新键。

切换编辑目标时由父级显式提供新值，或由编辑器按行身份（`lineKey`）变化处理草稿；同 `lineKey` 换新对象引用（服务端回填、列表刷新重构）不算换行，不得重置编辑中的草稿。不要原地改变跟踪字段来强制销毁并重建组件。

## 验证方法

人工评审 · 仅人工评审

- 草稿行保存后是否换了键？复制行能否得到独立的行标识？
- 父级以同 lineKey 换新对象（服务端回填、列表重构）时，编辑中的草稿与校验是否被误重置？$index 例外是否只用于固定集合？

**例外** 内容和顺序均不变的固定位置可以按下标跟踪。

**关联规则** [FE-ANG-001](./FE-ANG-001.md)、[FE-CMP-001](./FE-CMP-001.md)、[FE-UX-002](./FE-UX-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-ANG-003 原条款](../references/04-vue-angular-svelte.md#fe-ang-003)，读到下一条规则前停止。
