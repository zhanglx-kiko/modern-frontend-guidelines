/**
 * 构建 Stylelint 18 配置。
 * - 正式手册规则映射：
 *   - FE-CSS-001 -> declaration-block-no-duplicate-properties
 *   - FE-CSS-002 -> declaration-block-no-shorthand-property-overrides
 * - 其余规则属于工具基础质量检查，未计入正式手册条款数（见 docs/tooling-and-coverage.md）。
 * - 样式排版统一交由 Prettier 处理，避免与 Stylelint 产生冲突循环。
 */
export function createStylelintConfig({ includeViolations = false } = {}) {
  const baseIgnores = [
    '**/node_modules/**',
    '**/dist/**',
    '**/.next/**',
    '**/.nuxt/**',
    '**/.output/**',
    '**/.nitro/**',
    '**/.angular/**',
    '**/.svelte-kit/**',
    'site/.vitepress/**'
  ];

  return {
    ignoreFiles: includeViolations ? baseIgnores : [...baseIgnores, 'fixtures/lint/violations/**'],
    rules: {
      // 正式手册规则映射：FE-CSS-001（允许连续不同值的必要浏览器回退声明）
      'declaration-block-no-duplicate-properties': [
        true,
        {
          ignore: ['consecutive-duplicates-with-different-values']
        }
      ],
      // 正式手册规则映射：FE-CSS-002（禁止同块简写属性静默覆盖前序长写属性）
      'declaration-block-no-shorthand-property-overrides': true,
      // 工具基础配置（非正式手册条款）
      'block-no-empty': true,
      'color-no-invalid-hex': true,
      'media-feature-name-no-unknown': true,
      'no-duplicate-at-import-rules': true,
      'no-empty-source': true,
      'property-no-unknown': true,
      'selector-pseudo-class-no-unknown': true,
      'selector-pseudo-element-no-unknown': true,
      'unit-no-unknown': true
    }
  };
}

export default createStylelintConfig();
