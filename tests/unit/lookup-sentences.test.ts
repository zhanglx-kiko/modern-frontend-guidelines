import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const cli = path.resolve(
  import.meta.dirname,
  '../../skills/modern-frontend-guidelines/scripts/lookup.mjs'
);

// Keep each utterance intact. Null means the CLI must return no candidates at all.
const sets = {
  muse: [
    ['弹窗里点删除按钮表单却一起提交了', 'FE-HTML-001'],
    ['商品图片没写替代文字屏幕阅读器读不出内容', 'FE-HTML-004'],
    ['下拉菜单被父容器裁掉一半看不见', 'FE-CSS-005'],
    ['金额计算出现0.30000000004这种小数', 'FE-JS-005'],
    ['生日日期传到后端总是差一天时区不对', 'FE-JS-006'],
    ['接口返回的数据直接as any就用了', 'FE-TS-002'],
    ['点赞先变红接口失败了要把状态撤回来', 'FE-CMP-006'],
    ['Angular组件销毁了订阅还在跑没退订', 'FE-ANG-002'],
    ['Svelte里旧的美元冒号写法和runes混着用', 'FE-SVELTE-001'],
    ['页面刷新就报水合错误服务端和客户端渲染不一致', 'FE-SSR-008'],
    ['登录过期和没权限都弹一样的提示分不清401和403', 'FE-API-005'],
    ['上传进度到百分之百就提示成功但后端还在转码', 'FE-API-007'],
    ['搜索框快速打字旧结果把新结果覆盖了', 'FE-ASYNC-001'],
    ['表单填错了只变红边框没有文字说明哪里错', 'FE-UX-002'],
    ['表格勾选后翻页批量删除不知道删的是哪几条', 'FE-UX-005'],
    ['首屏大图加载太慢LCP指标很高', 'FE-PERF-004'],
    ['用户评论直接用innerHTML渲染到页面上', 'FE-SEC-001'],
    ['登录后跳转参数填了外站地址就被带走了', 'FE-SEC-003'],
    ['外部链接新窗口打开没加noopener', 'FE-SEC-008'],
    ['前端日志里把用户token原文打出来了', 'FE-SEC-009'],
    ['想先用报告模式试一下CSP别直接拦截', 'FE-SEC-007'],
    ['一万条列表滚动特别卡输入也延迟', 'FE-PERF-005'],
    ['改一下README里的错别字', null],
    ['后端SQL慢查询加个索引优化一下', null],
    ['给Python脚本加上日志输出', null],
    ['把会议纪要翻译成英文', null],
    ['给数据库表加一个字段做迁移', null]
  ],
  independent: [
    ['数量明明填了0怎么又变成默认值了', 'FE-GEN-001'],
    ['点取消也把整个表单交上去了', 'FE-HTML-001'],
    ['读屏软件念商品图的时候只念文件名', 'FE-HTML-004'],
    ['下拉框超出滚动区域的部分被截断了', 'FE-CSS-005'],
    ['两个价格加起来多出一长串小数', 'FE-JS-005'],
    ['选的生日保存之后往前挪了一天', 'FE-JS-006'],
    ['列表重新排序后正在编辑的内容跑到另一行了', 'FE-CMP-003'],
    ['父组件一刷新就把我还没保存的输入冲掉了', 'FE-CMP-004'],
    ['先把收藏数加一，请求失败后应该恢复原值', 'FE-CMP-006'],
    ['React里useEffect少写了依赖，离开页面还在监听', 'FE-REACT-007'],
    ['Vue里watch切换用户后上次请求还没取消', 'FE-VUE-002'],
    ['服务端生成的首屏跟浏览器第一次渲染对不上', 'FE-SSR-008'],
    ['提交订单点了两次就下了两单', 'FE-API-002'],
    ['登录已经失效了却提示没有访问权限', 'FE-API-005'],
    ['进度条走到100%了，附件还在后台处理', 'FE-API-007'],
    ['反复下载导出的文件后内存一直涨', 'FE-API-008'],
    ['连续搜两个词，先发的请求回来晚了把后面的结果顶掉了', 'FE-ASYNC-001'],
    ['对话框关掉以后焦点没有回到打开它的按钮', 'FE-A11Y-001'],
    ['侧边抽屉打开后手指一滑底下的页面也跟着动', 'FE-A11Y-008'],
    ['从详情页退回列表又得从头往下滑', 'FE-UX-009'],
    ['首页大图很晚才开始下载，LCP一直偏高', 'FE-PERF-004'],
    ['错误上报里能看到完整的登录令牌', 'FE-SEC-009'],
    ['校对一下产品周报里的标点符号', null],
    ['在Python里批量重命名本地目录', null],
    ['帮我给数据库的订单表补一个联合索引', null],
    ['统计一下今年每个月的销售额', null],
    ['请把这段公司介绍改成英文版', null]
  ]
} as const;

function lookup(query: string) {
  const text = execFileSync(process.execPath, [cli, query], { encoding: 'utf8' });
  const ids = Array.from(text.matchAll(/^rules\/(FE-[A-Z0-9]+-\d{3})\.md/gm), (m) => m[1]);
  expect(ids.length).toBeLessThanOrEqual(6);
  if (!ids.length) expect(text).toMatch(/^No matches\./);
  return ids;
}

for (const [name, cases] of Object.entries(sets)) {
  describe(name + ' whole-sentence lookup', () => {
    for (const [query, expected] of cases) {
      it(query, () => {
        const ids = lookup(query);
        if (expected === null) expect(ids).toEqual([]);
        else expect(ids[0]).toBe(expected);
      });
    }
  });
}

describe('ambiguous navigation, scrolling and watch signals', () => {
  it.each([
    '返回首页看一下列表',
    '列表滚动加载更多',
    'watch 视频教程',
    '从详情返回首页再查看列表',
    '列表滚动 加载更多',
    '列表滚动时自动加载下一页',
    '我想 watch 一段视频教程',
    'watch video tutorial',
    'watch a video'
  ])('leaves unrelated requests unmatched: %s', (query) => {
    expect(lookup(query)).toEqual([]);
  });

  it.each([
    ['返回订单列表后又回到顶部', 'FE-UX-009'],
    ['从详情返回商品列表又跳到第一行', 'FE-UX-009'],
    ['从详情返回商品列表又回到最上面', 'FE-UX-009'],
    ['返回商品列表，保留上次浏览位置', 'FE-UX-009'],
    ['返回商品列表后总是跳到开头', 'FE-UX-009'],
    ['列表滚动时掉帧', 'FE-PERF-005'],
    ['列表滚动时明显丢帧', 'FE-PERF-005'],
    ['列表滚动时不跟手', 'FE-PERF-005'],
    ['列表滚动加载更多时明显丢帧', 'FE-PERF-005'],
    ['列表滚动优化', 'FE-PERF-005'],
    ['watch', 'FE-VUE-002'],
    ['watch 用户变化', 'FE-VUE-002'],
    ['watch 视频地址变化', 'FE-VUE-002'],
    ['Vue3 watch 视频教程', 'FE-VUE-002'],
    ['Vue3 watch', 'FE-VUE-002'],
    ['列表滚动加载更多时输入延迟', 'FE-PERF-005'],
    ['列表滚动', 'FE-PERF-005'],
    ['watch 视频教程，登录过期', 'FE-API-005']
  ])('keeps relevant requests: %s', (query, expected) => {
    expect(lookup(query)[0]).toBe(expected);
  });
});

it('filters competing frameworks only for a complete framework name and version', () => {
  expect(lookup('computed')).toContain('FE-ANG-001');
  expect(lookup('Vue3')).toContain('FE-VUE-001');
  expect(lookup('React18')).toContain('FE-REACT-002');
  const vue = lookup('Vue3 computed');
  expect(vue).toContain('FE-VUE-001');
  expect(vue).toContain('FE-CMP-001');
  expect(vue).not.toContain('FE-ANG-001');
  expect(lookup('React18 watch')).toEqual([]);
  expect(lookup('React18beta watch')).toContain('FE-VUE-002');
  expect(lookup('preReact18 watch')).toContain('FE-VUE-002');
});

it('keeps identifier boundaries inside prose and respects framework scope next to Han text', () => {
  for (const query of [
    '更新companyName字段的中文注释',
    '请把keyboardShortcut改个名字',
    '把scrum会议安排挪到周二',
    '给formidable写一个介绍',
    'formidable 和 anyThing 的缩写是什么',
    '我把价格表里的小数点加粗了',
    '日记里写着我今天生日要往前走',
    '项目的下载速度和内存是多少'
  ]) {
    expect(lookup(query), query).toEqual([]);
  }
  expect(lookup('在Nuxt里调用useEffect的报错').some((id) => id?.startsWith('FE-REACT-'))).toBe(
    false
  );
  expect(lookup('滚动位置恢复')[0]).toBe('FE-UX-009');
  expect(lookup('FE-HTML-004 图片加载慢时怎么处理')[0]).toBe('FE-HTML-004');
  expect(lookup('在Next.js里useEffect少写了依赖')[0]).toBe('FE-REACT-007');
  expect(lookup('Vue里watch切换路由时清理旧请求')[0]).toBe('FE-VUE-002');
});
