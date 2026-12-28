import fs from 'node:fs';
import path from 'node:path';
import { ESLint } from 'eslint';
import { expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');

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
    const files = {
      'field.tsx': field,
      'field.spec.tsx': field,
      'shared.tsx': shared,
      'shared.test.tsx': shared,
      'valid.tsx': valid,
      'bad.vue': '<template><img src="/photo.png"></template>'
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
        (file) => framework === 'vue' || file.endsWith('.tsx')
      );
      for (const file of names)
        fs.writeFileSync(path.join(cwd, file), files[file as keyof typeof files]);
      const results = await eslint.lintFiles(names);
      const diagnostics = Object.fromEntries(
        results.map(({ filePath, messages }) => [
          path.basename(filePath),
          messages.map(({ severity, message }) => [severity, message.split(':')[0]])
        ])
      );
      const controlled = framework === 'react' ? [[2, 'FE-REACT-005']] : [];
      expect(diagnostics, framework).toEqual({
        'field.tsx': controlled,
        'field.spec.tsx': controlled,
        'shared.tsx': [
          [2, 'FE-HTML-004'],
          [2, 'FE-TS-002']
        ],
        'shared.test.tsx': [[2, 'FE-HTML-004']],
        'valid.tsx': [],
        ...(framework === 'vue' ? { 'bad.vue': [[2, 'FE-HTML-004']] } : {})
      });
    }
  } finally {
    fs.rmSync(project, { recursive: true, force: true });
  }
}, 60_000);
