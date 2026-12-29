---
id: FE-ANG-004
titleZh: Angular 控件用 model 回传值，确认动作单独发出
titleEn: Use Angular model for editable values and a separate output for confirmation
summaryEn: Bind a writable signal directly to a model input. Keep immediate value changes distinct from commands that require confirmation.
level: 推荐
chapter: '09'
domain: ANG
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
    - universal
  phases:
    - authoring
    - client-runtime
  languages:
    - typescript
  languageVersion: TypeScript 6.0 / ES2022+
  frameworks:
    - name: Angular
      version: 22.x
  metaFrameworks: []
  scenarios:
    - 分页器、数量步进器和需要二次确认的操作
sources:
  - key: angular-input-model
    basis: model 允许子组件写入，Angular 自动生成同名加 Change 的输出。双向绑定可直接传入父组件可写信号。
    boundary: 示例约束独立控件契约，不代替 Angular 表单适配器。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 样板使用显式 input 与 output。尚无自动化覆盖本例的双向模型。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 一次增减是否引起重复请求？父级程序化重置是否也误发了确认操作？
exceptions:
  allowed: true
  summary: 单向展示和明确命令均可使用 input 与 output 组合。
  conditions:
    - 调用方必须先校验、批准或拒绝子组件的建议值。
  approvalAndVerification: 检查用户操作、反向回填和取消分支的输出次数。
relatedRules:
  - FE-ANG-001
  - FE-CMP-002
  - FE-API-002
keywords:
  zh:
    - Angular双向绑定
    - 模型输入
    - 重复提交
    - 父子通信
  en:
    - Angular model input
    - two-way binding
    - valueChange
    - writable signal
---

## 正文规定

子组件能直接调整当前值时，可用 `model` 声明该值。父组件若持有可写信号，在双向绑定中传信号本身。普通单向输入仍读取其当前值。需要确认的写入使用明确的动作输出，避免将模型的每次变化都解释为提交。

`model` 已提供对应的 `Change` 输出，不要再定义同名事件。若父级需要否决变更，使用只读 `input` 配合表达意图的 `output`，由父级决定新值。

## 原因与典型错误后果

把读取信号的函数调用放在双向赋值目标，模板编译可能报错。将同一写命令同时接到模型变化和确认按钮，用户仅试调一次数量就已经产生了副作用。

## 正例

下列控件只改变草稿数量。父组件通过 `<app-count [(quantity)]="draft" (confirmed)="reserve($event)" />` 接入，`draft` 是初值为 1 的可写信号。

```ts
import { Component, model, output } from '@angular/core';

@Component({
  selector: 'app-count',
  template: `
    <button type="button" (click)="increment()">增加一件</button>
    <span>待预留 {{ quantity() }} 件</span>
    <button type="button" (click)="confirmed.emit(quantity())">确认预留</button>
  `
})
export class CountControl {
  readonly quantity = model.required<number>();
  readonly confirmed = output<number>();

  increment(): void {
    this.quantity.update((value) => value + 1);
  }
}
```

## 反例

这段绑定可以通过模板检查，但调整后再确认会向父级发送两次预留意图。

```html
<app-count [(quantity)]="draft" (quantityChange)="reserve($event)" (confirmed)="reserve($event)" />
```

## 例外与不适用条件

自动保存型控件可以在有效值变化时发起受控保存，需另外处理防重与失败。存量 `@Input` / `@Output` 已满足契约时无需仅为语法重写。

## 检查方式与覆盖边界

从 1 连续调到 3，父级应为 3，预留次数仍为 0。父级把值改为 2，控件随之显示 2。点击确认一次，只收到一次参数为 2 的命令。再独立验证父级防重及服务端结果。
