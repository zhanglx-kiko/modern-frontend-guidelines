// FE-PERF-003 切片：window/document/globalThis 上注册匿名监听、且没给 signal、
// 也不是 once:true 时报错。命名函数、signal 集中解绑、once 一次性监听都放行。
// 局部元素上的监听不在本条范围（随节点回收），不查。
export default {
  meta: {
    type: 'problem',
    docs: { description: 'disallow anonymous listeners on long-lived targets without signal/once' },
    schema: [],
    messages: {
      anon: 'FE-PERF-003: 长生命周期目标上的匿名监听无法解绑；改用命名函数 + removeEventListener，或传 { signal }，或确属一次性时 { once: true }。'
    }
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = node.callee;
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        if (callee.property.name !== 'addEventListener') return;
        const target = callee.object;
        if (
          target.type !== 'Identifier' ||
          !['window', 'document', 'globalThis'].includes(target.name)
        )
          return;
        const handler = node.arguments[1];
        if (!handler || !['ArrowFunctionExpression', 'FunctionExpression'].includes(handler.type))
          return;
        const options = node.arguments[2];
        if (options && options.type === 'ObjectExpression') {
          const keys = options.properties
            .filter((p) => p.type === 'Property' && !p.computed)
            .map((p) => p.key.name ?? p.key.value);
          if (keys.includes('signal')) return;
          const once = options.properties.find(
            (p) => p.type === 'Property' && (p.key.name ?? p.key.value) === 'once'
          );
          if (once && once.value.type === 'Literal' && once.value.value === true) return;
        }
        context.report({ node: handler, messageId: 'anon' });
      }
    };
  }
};
