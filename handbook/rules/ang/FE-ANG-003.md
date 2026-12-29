---
id: FE-ANG-003
titleZh: Angular 的 @for 按行身份跟踪，显式处理编辑器重置
titleEn: Track Angular @for views by row identity and reset editors explicitly
summaryEn: Track an immutable, unique line ID. Do not rely on mutating a tracked property to recreate a child editor.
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
    - 订单明细中多行属于同一商品，允许重排、复制与服务端回填
sources:
  - key: angular-for-track
    basis: '@for 使用 track 对应数据与视图，track 表达式决定行身份。不要依赖改 track 字段来重建视图：本条不断言对象引用不变而跟踪字段改变时的复用行为，重置一律显式处理。'
    boundary: 用稳定的行级标识和显式重置约定是应用设计。不要把 @for 的行为套到旧 *ngFor。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 样板只按规则 ID 跟踪，未自动覆盖临时 ID、复制行和回填。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 草稿行保存后是否换了键？复制行能否得到独立的行标识？
    - 父级以同 lineKey 换新对象（服务端回填、列表重构）时，编辑中的草稿与校验是否被误重置？$index 例外是否只用于固定集合？
exceptions:
  allowed: true
  summary: 内容和顺序均不变的固定位置可以按下标跟踪。
  conditions:
    - 不支持重排、插入或删除，没有跨位置保留的状态。
  approvalAndVerification: 检查重复商品、复制、保存回填和删除后焦点与草稿归属。
relatedRules:
  - FE-ANG-001
  - FE-CMP-001
  - FE-UX-002
keywords:
  zh:
    - Angular列表复用
    - 订单明细
    - 重复商品
    - 跟踪键
  en:
    - Angular @for track
    - duplicate keys
    - view reuse
    - line identity
---

## 正文规定

用 `@for` 渲染动态明细时，为每条明细提供唯一且稳定的跟踪字段。同一商品可以有多条记录，不能把商品编号当作行号。新建行在加入草稿时分配一次本地键，服务端回填的持久 ID 存在另一字段，复制行则分配新键。

切换编辑目标时由父级显式提供新值，或由编辑器按行身份（`lineKey`）变化处理草稿；同 `lineKey` 换新对象引用（服务端回填、列表刷新重构）不算换行，不得重置编辑中的草稿。不要原地改变跟踪字段来强制销毁并重建组件。

## 原因与典型错误后果

重复的键会使多行对应同一身份。按对象引用跟踪时，接口重新构造整批记录又可能导致整表重建。若指望改跟踪字段或构造器重跑来清空草稿，行视图被复用时校验错误与旧草稿可能残留，因此重置必须显式处理（见正例）。

## 正例

`lineKey` 在创建行时确定，`lineId` 可在首次保存后回填。

```html
@for (line of lines(); track line.lineKey) {
<app-quantity [line]="line" (changed)="edit(line.lineKey, $event)" />
} @empty {
<p>尚未添加明细</p>
}
```

编辑器按行身份（`lineKey`）显式重置草稿与校验，不靠 track 字段变化或构造器重跑，也不以对象引用为源——父级同 key 换新对象时草稿保留：

```ts
// app-quantity 内部（片段）：lineKey 变化时草稿回到新行值、校验清空
readonly line = input.required<Line>();
// 以 lineKey 为源：同 key 换新对象不重置，只有真正换行才回到新行值、清校验。
// computation 里用 untracked 读当前行值，避免 line 引用变化本身触发重算。
readonly draft = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => untracked(() => this.line().quantity)
});
readonly error = linkedSignal({
  source: () => this.line().lineKey,
  computation: () => null as string | null
});
```

## 反例

```html
@for (line of lines(); track line.productId) {
<app-quantity [line]="line" (changed)="edit(line.productId, $event)" />
}
```

## 例外与不适用条件

只展示固定列名的集合可用 `$index`。若关闭编辑器应丢弃输入，应先完成离开确认，再主动清除草稿和校验结果。

## 检查方式与覆盖边界

同一商品按两个仓库添加两行，各输入不同数量。交换顺序后保存，记录服务端返回新 ID 时的行组件与焦点。确认第二个仓库仍获得自己的数量，再复制一行，编辑副本不改变原行。需在业务模板运行。
