# FE-TS-005 · Use type parameters for relationships callers need

**执行摘要** 让泛型表达调用者需要的类型关系。

> v0.1.0 · 【推荐】 · Infer the item type from the input. Remove caller-selected return types that are unsupported by a decoder or an input relationship.

**适用** 宿主 browser/node/worker/universal；阶段 authoring/ssr/client-runtime/test；语言 typescript (TypeScript 6.0.3)

**场景信号** 公共选择器、列表工具、接口解码器和组件类型设计

## 正文规定

先用两个真实调用描述所需关系。对列表查找，返回元素应保留输入行的附加字段，并允许未找到。优先让编译器从实参推导类型，只约束算法实际读取的属性。

若调用方想写什么返回类型都能通过，检查是否用 `as T` 掩盖了缺少解码器的问题。复杂条件类型和重载只有在能消除真实错误、且错误信息可理解时才值得保留。

## 验证方法

人工评审 · 仅人工评审

- 用订单行与成员行分别调用正例，检查各自字段可推导。传入无 id 的行应报类型错误，查询不存在的编号应返回 undefined。

**例外** 类型工厂或声明文件可需要显式类型实参。

**关联规则** [FE-TS-002](./FE-TS-002.md)、[FE-GEN-004](./FE-GEN-004.md)、[FE-CMP-002](./FE-CMP-002.md)

按手册自动生成。涉及例外、未列条件或证据时，只查[FE-TS-005 原条款](../references/02-javascript-typescript.md#fe-ts-005)，读到下一条规则前停止。
