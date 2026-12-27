---
id: FE-UX-009
titleZh: 返回列表时恢复滚动位置，新导航回到顶部
titleEn: Restore scroll position on return, start new navigation at the top
summaryEn: Save list and page scroll positions per history entry, restore them after content renders when the user goes back, and scroll to the top (or fragment target) on genuinely new navigation.
level: 推荐
chapter: '13'
domain: UX
status: active
introducedIn: '1.0.0'
scope:
  hosts:
    - browser
  phases:
    - authoring
    - client-runtime
    - test
  languages:
    - javascript
    - typescript
    - html
  frameworks: []
  metaFrameworks: []
  scenarios:
    - 列表进详情再返回、筛选结果翻页后返回、长页面前进后退
sources:
  - key: mdn-history-scroll-restoration
    basis: history.scrollRestoration 为 auto 时浏览器在历史遍历时恢复该条目保存的滚动位置，为 manual 时由页面自己负责恢复。
    boundary: 浏览器只管文档滚动容器；列表内部的独立滚动区域不在其恢复范围内，须由应用保存。
  - key: lx-engineering-policy
    basis: 按历史条目保存位置、内容渲染后再恢复、新导航回顶部，为凌霄版工程约定。
    boundary: 恢复到哪一条记录、数据变化后如何定位，由业务契约决定。
verification:
  methods:
    - manual
  coverage: manual-only
  coverageSummary: 本仓未内置滚动恢复样板，需要在目标项目按后退、前进、刷新三条路径人工核对。
  checkers: []
  fixtures: []
  tests: []
  manualReviewPoints:
    - 列表滚到中段进详情再后退，是否回到离开时的位置且不闪跳；前进到新页面是否回顶部或锚点。
    - 筛选条件变化后是否回到顶部，旧位置没有被套到新结果上。
    - 数据异步加载时恢复是否等内容高度足够，没有被钳制到顶部后停在那里。
exceptions:
  allowed: true
  summary: 明确要求每次进入都从顶部开始的页面可以不恢复。
  conditions:
    - 例如向导步骤页、支付确认页，恢复旧位置反而会误导用户以为还在上一步。
  approvalAndVerification: 在评审中写明不恢复的页面清单与理由，并核对后退行为与文案一致。
relatedRules:
  - FE-API-003
  - FE-UX-001
  - FE-ASYNC-001
  - FE-A11Y-001
keywords:
  zh:
    - 滚动位置恢复
    - 返回列表位置
    - 回到顶部
    - 后退恢复
    - scrollRestoration
    - 返回顶部了
    - 后退位置丢了
    - 列表位置没了
    - 返回列表
    - 退回列表
    - 滚动位置丢失
  en:
    - scroll restoration
    - restore scroll position
    - back to list position
    - scroll to top
---

## 正文规定

用户从列表进详情再后退，应回到离开时的滚动位置；点进一个新页面，应从顶部（或地址锚点指向处）开始。两件事分开处理，别用一套逻辑糊弄。

- 多页应用先别关浏览器的自动恢复：`history.scrollRestoration` 默认 `auto`，后退时浏览器会把位置还回来。单页应用里内容是异步渲染的，浏览器恢复的时机在新内容进 DOM 之前，位置会被钳制到当时的最大高度。确需自己管时设为 `manual`，并把三件事做全：离开条目前保存位置、内容渲染完再恢复、新导航回顶部。只设 `manual` 不做恢复，等于把后退位置弄丢。
- 位置按历史条目存，不按 URL 存：同一地址在历史里出现两次，位置可以不同。用条目标识做键，存内存或 `sessionStorage`（刷新后还要恢复就用后者）。
- 列表是独立滚动容器时，浏览器恢复只管文档，不管容器。容器位置自己保存、自己恢复，口径同上。
- 恢复要等内容高度够：数据回来、列表渲染完再滚。高度还不够就先滚，会被钳到顶部，之后内容长高也不会自动补。等不到就放弃恢复、停在顶部并给出可达入口，不要反复重试造成跳动。
- 筛选、排序、页大小变化是新查询（见 `FE-API-003`），回到顶部，旧位置不许套到新结果上。数据已变化、原记录被删时，恢复到相邻位置或顶部，并让用户看得出发生了什么，不要停在空白中段。
- 恢复滚动不抢焦点：焦点去向按 `FE-A11Y-001`，用户后退后键盘位置应落在可操作处，不要因为滚了页面把焦点丢回 `body`。

## 原因与典型错误后果

订单列表滚到第 80 条，点进详情看一眼，后退回列表顶部，还得重新滚、重新找。用户会以为筛选被清了，甚至重复处理同一条。反过来，新导航不回顶部，新页面停在半截，用户以为页面没加载完。两种毛病都来自把“返回”和“新进入”当成同一件事。

## 正例

```ts
// 单页应用自管恢复：按条目标识保存文档滚动位置，渲染完再恢复
const positions = new Map<string, number>();

export function installScrollRestoration(entryKey: () => string, showRestoreEntry: () => void) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  let current = entryKey();

  return {
    // 离开当前条目前调用（路由切换前）
    save() {
      positions.set(current, window.scrollY);
    },
    // 新导航渲染完调用：回顶部或锚点
    enterNew() {
      current = entryKey();
      const hash = location.hash.slice(1);
      const target = hash ? document.getElementById(hash) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
    },
    // 后退/前进渲染完调用：高度够了才恢复；不够就停在顶部，并露出可达入口
    // （如「回到刚才的位置」），别钳到半截，也别反复重试把页面跳来跳去
    enterRestored() {
      current = entryKey();
      const y = positions.get(current) ?? 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      if (max < y) {
        window.scrollTo(0, 0);
        showRestoreEntry();
        return;
      }
      window.scrollTo(0, y);
    }
  };
}
```

## 反例

```ts
// 违规一：关掉自动恢复却不做任何恢复，后退回列表永远在顶部
history.scrollRestoration = 'manual';

// 违规二：按 URL 存位置，同一地址两次进入互相覆盖；
// 且在数据回来前就恢复，高度不够被钳到顶部
const byUrl = new Map<string, number>();
addEventListener('popstate', () => window.scrollTo(0, byUrl.get(location.href) ?? 0));
```

## 例外与不适用条件

向导步骤、支付确认等明确要求每次从顶部开始的页面可以不恢复，但要在评审中列明清单。后退缓存（bfcache）整页恢复时位置天然保留，不要再叠加一层手动恢复造成跳动。

## 检查方式与覆盖边界

列表滚到中段进详情，后退核对位置与焦点；再前进、刷新各走一遍。改一次筛选条件，核对回到顶部。让列表数据延迟返回，核对恢复发生在渲染之后、没有先跳顶部再跳中段。此项需要在目标项目单独验收，本仓无内置样板覆盖。
