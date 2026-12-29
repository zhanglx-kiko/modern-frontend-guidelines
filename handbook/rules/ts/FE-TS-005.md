---
id: FE-TS-005
titleZh: 让泛型表达调用者需要的类型关系
titleEn: Use type parameters for relationships callers need
summaryEn: Infer the item type from the input. Remove caller-selected return types that are unsupported by a decoder or an input relationship.
level: 推荐
chapter: '05'
domain: TS
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - node
    - worker
    - universal
  phases:
    - authoring
    - ssr
    - client-runtime
    - test
  languages:
    - typescript
  languageVersion: TypeScript 6.0.3
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 公共选择器、列表工具、接口解码器和组件类型设计
sources:
  - key: ts-function-generics
    basis: 官方建议尽量使用较少的类型参数，并让它们表达输入和输出之间的联系。
    boundary: 属于设计指导，不设泛型个数上限。
  - key: ts-handbook-everyday-types
    basis: 断言不执行运行时校验。
    boundary: 写出泛型返回类型不能验证外部数据。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 通用复杂度指标判断不了 API 好不好读，本仓未设置泛型层数门禁。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 用订单行与成员行分别调用正例，检查各自字段可推导。传入无 id 的行应报类型错误，查询不存在的编号应返回 undefined。
exceptions:
  allowed: true
  summary: 类型工厂或声明文件可需要显式类型实参。
  conditions:
    - 如果由调用方提供解析函数或描述结构的值，返回类型可由其推导，仍需验证运行时失败分支。
  approvalAndVerification: 用真实调用方对比推导、报错位置和维护成本。
relatedRules:
  - FE-TS-002
  - FE-GEN-004
  - FE-CMP-002
keywords:
  zh:
    - 泛型推导
    - 类型体操
    - 泛型滥用
    - 接口解码
  en:
    - generic inference
    - type parameter
    - type gymnastics
    - decoder
---

## 正文规定

先用两个真实调用描述所需关系。对列表查找，返回元素应保留输入行的附加字段，并允许未找到。优先让编译器从实参推导类型，只约束算法实际读取的属性。

若调用方想写什么返回类型都能通过，检查是否用 `as T` 掩盖了缺少解码器的问题。复杂条件类型和重载只有在能消除真实错误、且错误信息可理解时才值得保留。

## 原因与典型错误后果

同一个输入能随意声明成用户或账单，编辑器提示会显得很准确，真正缺失的属性却只能在运行时暴露。

## 正例

```ts
export function findById<T extends { id: string }>(rows: readonly T[], id: string) {
  return rows.find((row) => row.id === id);
}
const row = findById([{ id: 'a', totalCents: 45 }], 'a');
export const amount = row?.totalCents; // number | undefined

// 合法泛型：返回类型由调用方提供的解析函数推导，解析函数做运行期校验，
// 与反例 decode<T>(payload): T 的区别在于 T 有真实来源、失败有分支
export function decodeWith<T>(payload: unknown, parse: (value: unknown) => T): T {
  return parse(payload);
}
export const decoded = decodeWith({ totalCents: 45 }, (value) => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('totalCents' in value) ||
    typeof value.totalCents !== 'number'
  ) {
    throw new Error('载荷缺少数值 totalCents');
  }
  return { totalCents: value.totalCents };
});
```

## 反例

```ts
function decode<T>(payload: unknown): T {
  return payload as T;
}
const row = decode<{ totalCents: number }>({ total: '45.00' });
row.totalCents.toFixed(2);
```

## 例外与不适用条件

类型工厂或声明文件可需要显式类型实参。如果由调用方提供解析函数或描述结构的值，返回类型可由其推导，仍需验证运行时失败分支。

## 检查方式与覆盖边界

用订单行与成员行分别调用正例，检查各自字段可推导。传入无 id 的行应报类型错误，查询不存在的编号应返回 undefined。

通用复杂度指标判断不了 API 好不好读，本仓未设置泛型层数门禁。
