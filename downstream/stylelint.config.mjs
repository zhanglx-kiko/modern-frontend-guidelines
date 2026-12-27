// FE-CSS-001 / FE-CSS-002 映射，stylelint 18.2
export default {
  ignoreFiles: ['**/node_modules/**', '**/dist/**'],
  rules: {
    'declaration-block-no-duplicate-properties': [
      true,
      { ignore: ['consecutive-duplicates-with-different-values'] }
    ],
    'declaration-block-no-shorthand-property-overrides': true,
    'block-no-empty': true,
    'color-no-invalid-hex': true,
    'property-no-unknown': true,
    'unit-no-unknown': true
  }
};
