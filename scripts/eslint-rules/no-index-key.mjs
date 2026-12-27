// FE-CMP-003 切片（warn）：列表 map 回调的下标参数被直接用作 key 时提醒。
// 选择器分不清 key={index} 里的 index 是不是下标，故写小规则盯住 map 第二参：
// 只报「key 表达式恰好是该下标标识符」的写法，key={item.id}、key={`${index}-${item.id}`}
// 等复合表达式放行（复合键是否稳定仍靠评审）。warn 级：固定不重排的静态列表用下标
// 并非必错，靠评审确认，不拦 CI。
export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'warn when a map callback index parameter is used directly as key' },
    schema: [],
    messages: {
      indexKey:
        'FE-CMP-003: key 直接用 map 下标，排序/插入/删除后行状态会串位；改用业务稳定 ID，确属固定不重排的静态列表须在评审中说明。'
    }
  },
  create(context) {
    const indexParamNames = [];
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        if (callee.property.name !== 'map') return;
        const callback = node.arguments[0];
        if (!callback || !['ArrowFunctionExpression', 'FunctionExpression'].includes(callback.type))
          return;
        const indexParam = callback.params[1];
        if (!indexParam || indexParam.type !== 'Identifier') return;
        indexParamNames.push(indexParam.name);
      },
      'CallExpression:exit'(node) {
        const callee = node.callee;
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        if (callee.property.name !== 'map') return;
        const callback = node.arguments[0];
        if (!callback || !['ArrowFunctionExpression', 'FunctionExpression'].includes(callback.type))
          return;
        const indexParam = callback.params[1];
        if (!indexParam || indexParam.type !== 'Identifier') return;
        indexParamNames.pop();
      },
      JSXAttribute(node) {
        if (node.name.name !== 'key') return;
        const value = node.value;
        if (!value || value.type !== 'JSXExpressionContainer') return;
        const expr = value.expression;
        if (expr.type !== 'Identifier') return;
        if (indexParamNames.includes(expr.name)) {
          context.report({ node, messageId: 'indexKey' });
        }
      }
    };
  }
};
