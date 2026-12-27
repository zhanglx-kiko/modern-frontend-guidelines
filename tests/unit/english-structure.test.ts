import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { buildExpectedArtifacts } from '../../scripts/lib/generator-core.mjs';
import { validateHandbook } from '../../scripts/lib/rule-validator.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const body = [
  '## Requirements',
  'Use the agreed format.',
  '## Rationale and typical failure consequences',
  'Avoid data loss.',
  '## Positive example',
  '~~~~md',
  '~~~',
  '## Negative example',
  '# This is code.',
  '~~~~',
  '## Negative example',
  'Short.',
  '## Exceptions and non-applicability',
  'None.',
  '## Verification and coverage boundaries',
  'Review the output.'
].join('\n');

it('checks translated paths and six nonempty sections outside code fences', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-english-'));
  try {
    fs.cpSync(path.join(root, 'handbook'), path.join(dir, 'handbook'), { recursive: true });
    const file = (relative: string) => path.join(dir, 'handbook/rules-en', relative);
    const validate = () =>
      validateHandbook(dir, {
        checkFileRefs: false,
        schemaDir: path.join(root, 'schemas')
      });
    fs.writeFileSync(file('gen/FE-GEN-001.md'), body);
    const accepted = validate();
    expect(accepted.errors).toEqual([]);
    const full = buildExpectedArtifacts(accepted.data!).get('generated/handbook.en.md');
    expect(full).toContain(
      '~~~~md\n~~~\n## Negative example\n# This is code.\n~~~~\n### Negative example\nShort.'
    );

    fs.renameSync(file('gen/FE-GEN-001.md'), file('js/FE-GEN-001.md'));
    fs.copyFileSync(file('gen/FE-GEN-002.md'), file('js/FE-GEN-002.md'));
    fs.writeFileSync(
      file('gen/FE-GEN-003.md'),
      body.replace('## Negative example\nShort.', 'Short.')
    );
    fs.writeFileSync(file('gen/FE-GEN-004.md'), body.replace('None.', '  \t\n'));
    fs.writeFileSync(
      file('gen/FE-GEN-005.md'),
      body
        .replace('## Requirements', '## Switch')
        .replace('## Positive example', '## Requirements')
        .replace('## Switch', '## Positive example')
    );
    fs.writeFileSync(file('js/FE-JS-001.md'), body + '\n## Requirements\nAgain.');
    fs.writeFileSync(file('js/FE-JS-002.md'), body + '\n~~~js\nconst value = 1;');
    const result = validate();
    expect(result.valid).toBe(false);
    for (const [id, message] of Object.entries({
      'FE-GEN-001': 'handbook/rules-en/gen/FE-GEN-001.md',
      'FE-GEN-002': 'Duplicate English rule ID',
      'FE-GEN-003': 'Missing English heading "## Negative example"',
      'FE-GEN-004': 'Empty English section "## Exceptions and non-applicability"',
      'FE-GEN-005': 'canonical order',
      'FE-JS-001': 'Duplicate H2 section',
      'FE-JS-002': 'Unclosed fenced code block'
    })) {
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          ruleId: id,
          field: '/english',
          message: expect.stringContaining(message)
        })
      );
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
