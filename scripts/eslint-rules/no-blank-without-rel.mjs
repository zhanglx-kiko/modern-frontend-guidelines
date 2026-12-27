// FE-SEC-008 切片（warn）：<a target="_blank"> 的 rel 须同时含 noopener 与
// noreferrer，缺哪个报哪个。本条是【推荐】级，故 warn 不拦 CI、靠评审确认，
// 与规则等级对齐（此前用 no-restricted-syntax 选择器只能 error，严于本条）。
// 只查字面量：target 非 "_blank" 字面量、带 {...spread}、rel 为动态表达式
// （变量/拼接结果查不到实际 token）一律放行，宁可漏检不误报，动态值靠评审。
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'warn when target="_blank" lacks rel="noopener noreferrer"' },
    schema: [],
    messages: {
      missingNoopener:
        'FE-SEC-008: target="_blank" 必须显式 rel="noopener noreferrer"（缺 noopener）。',
      missingNoreferrer:
        'FE-SEC-008: target="_blank" 必须显式 rel="noopener noreferrer"（缺 noreferrer）。'
    }
  },
  create(context) {
    // 取属性的字面量字符串值：rel="..." 与 rel={'...'} 两种写法；
    // 动态表达式返回 undefined（放行），无值属性返回 null（视为缺失）。
    function literalValue(attr) {
      if (!attr.value) return null;
      if (attr.value.type === 'Literal') return String(attr.value.value);
      if (
        attr.value.type === 'JSXExpressionContainer' &&
        attr.value.expression.type === 'Literal' &&
        typeof attr.value.expression.value === 'string'
      ) {
        return attr.value.expression.value;
      }
      return undefined;
    }
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'a') return;
        if (node.attributes.some((attr) => attr.type === 'JSXSpreadAttribute')) return;
        const target = node.attributes.find(
          (attr) => attr.type === 'JSXAttribute' && attr.name.name === 'target'
        );
        if (!target || literalValue(target) !== '_blank') return;
        const rel = node.attributes.find(
          (attr) => attr.type === 'JSXAttribute' && attr.name.name === 'rel'
        );
        const relValue = rel ? literalValue(rel) : null;
        if (relValue === undefined) return; // 动态 rel 放行，靠评审
        const tokens = new Set((relValue ?? '').toLowerCase().split(/\s+/).filter(Boolean));
        if (!tokens.has('noopener')) context.report({ node, messageId: 'missingNoopener' });
        if (!tokens.has('noreferrer')) context.report({ node, messageId: 'missingNoreferrer' });
      }
    };
  }
};
