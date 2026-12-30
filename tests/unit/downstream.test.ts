import fs from 'node:fs';
import path from 'node:path';
import { ESLint, Linter, type Rule } from 'eslint';
import noIndexKey from '../../scripts/eslint-rules/no-index-key.mjs';
import downstreamNoIndexKey from '../../downstream/eslint-rules/no-index-key.mjs';
import { expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');

it('resolves map index bindings before warning about JSX keys in both custom-rule copies', () => {
  const cases = [
    {
      code: 'items.map((item, index) => <Row key={index} />);',
      expected: 1
    },
    {
      code: 'items.map(function (item, index) { function render(index) { return <Row key={index} />; } return render(index); }, thisArg);',
      expected: 0
    },
    {
      code: 'items.map(function (item, index) { function render(index) { return <Row key={index} />; } return <Row key={index} />; }, thisArg);',
      expected: 1
    },
    {
      code: 'items.map((item, index) => items.map((child) => <Row key={index} />));',
      expected: 1
    }
  ];

  for (const rule of [noIndexKey, downstreamNoIndexKey]) {
    const linter = new Linter();
    const config: Linter.Config = {
      languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parserOptions: { ecmaFeatures: { jsx: true } }
      },
      plugins: {
        test: { rules: { 'no-index-key': rule as unknown as Rule.RuleModule } }
      },
      rules: { 'test/no-index-key': 'warn' }
    };

    for (const testCase of cases) {
      expect(linter.verify(testCase.code, config).length).toBe(testCase.expected);
    }
  }
});

// Run the same pruned flat configs a consumer would copy, using only the root dev dependencies.
it('keeps React controlled-input checks out of Vue TSX and preserves shared and test selectors', async () => {
  const scratch = path.join(root, 'target');
  fs.mkdirSync(scratch, { recursive: true });
  const project = fs.mkdtempSync(path.join(scratch, 'downstream-'));
  try {
    const source = path.join(root, 'downstream');
    const config = fs.readFileSync(path.join(source, 'eslint.config.mjs'), 'utf8');
    const common = config
      .slice(0, config.indexOf('  // Angular 段'))
      .replace(/^import (angular|svelte) .*\n/gm, '');
    const react = common
      .slice(0, common.indexOf('  // Vue 段'))
      .replace(/^import (vue|vueParser) .*\n/gm, '');
    const vue = common
      .replace(/^import reactHooks .*\n/m, '')
      .replace(/  \/\/ React 段[\s\S]*?(?=  \/\/ Vue 段)/, '');
    const field =
      'declare const save: () => void; export const field = <input value="a" onInput={save} />;';
    const shared = 'export const photo = <img src="a" />; export const n = 1 as unknown as string;';
    const valid =
      'declare const save: () => void; export const fields = <><input value="a" onChange={save} /><input value="b" readOnly /></>;';
    const stub = 'export const reset = <input onReset={() => {}} />;';
    const files = {
      'stub.tsx': stub,
      'stub.test.tsx': stub,
      'field.tsx': field,
      'field.spec.tsx': field,
      'shared.tsx': shared,
      'shared.test.tsx': shared,
      'valid.tsx': valid,
      'bad.vue': '<template><img src="/photo.png"></template>',
      'scripts/check.mjs': 'process.env.NODE_ENV;',
      'src/check.mjs': 'process.env.NODE_ENV;'
    };
    // In CI, typescript-eslint treats a second parse of the same path as an autofix pass.
    // Give each consumer its own project so both runs see the ambient JSX declarations.
    for (const [framework, preset] of Object.entries({ vue, react })) {
      const cwd = path.join(project, framework);
      fs.mkdirSync(cwd);
      fs.cpSync(path.join(source, 'eslint-rules'), path.join(cwd, 'eslint-rules'), {
        recursive: true
      });
      fs.copyFileSync(
        path.join(source, 'tsconfig.base.json'),
        path.join(cwd, 'tsconfig.base.json')
      );
      fs.writeFileSync(
        path.join(cwd, 'tsconfig.json'),
        JSON.stringify({
          extends: './tsconfig.base.json',
          compilerOptions: { jsx: 'preserve', types: [] }
        })
      );
      fs.writeFileSync(
        path.join(cwd, 'jsx.d.ts'),
        'declare namespace JSX { type Element = object; interface IntrinsicElements { input: unknown; img: unknown } }'
      );
      fs.writeFileSync(path.join(cwd, 'eslint.config.mjs'), preset + '];\n');
      const eslint = new ESLint({ cwd, overrideConfigFile: path.join(cwd, 'eslint.config.mjs') });
      const names = Object.keys(files).filter(
        (file) => framework === 'vue' || file.endsWith('.tsx') || file.endsWith('.mjs')
      );
      for (const file of names) {
        const filePath = path.join(cwd, file);
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, files[file as keyof typeof files]);
      }
      const results = await eslint.lintFiles(names);
      const diagnostics = Object.fromEntries(
        results.map(({ filePath, messages }) => [
          path.relative(cwd, filePath).split(path.sep).join('/'),
          messages.map(({ severity, message }) => [severity, message.split(':')[0]])
        ])
      );
      const controlled = framework === 'react' ? [[2, 'FE-REACT-005']] : [];
      expect(diagnostics, framework).toEqual({
        'stub.tsx': [[2, 'FE-AGT-003']],
        'stub.test.tsx': [],
        'field.tsx': controlled,
        'field.spec.tsx': controlled,
        'shared.tsx': [
          [2, 'FE-HTML-004'],
          [2, 'FE-TS-002']
        ],
        'shared.test.tsx': [[2, 'FE-HTML-004']],
        'valid.tsx': [],
        'scripts/check.mjs': [],
        'src/check.mjs': [[2, "'process' is not defined."]],
        ...(framework === 'vue' ? { 'bad.vue': [[2, 'FE-HTML-004']] } : {})
      });
    }
  } finally {
    fs.rmSync(project, { recursive: true, force: true });
  }
}, 60_000);
