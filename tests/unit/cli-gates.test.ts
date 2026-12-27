import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  assertPortAvailable,
  parseVerifyExamplesArgs,
  VALID_EXAMPLE_TARGETS
} from '../../scripts/verify-examples.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');

function runNodeScript(relScript: string, args: readonly string[]) {
  return spawnSync(process.execPath, [path.join(repoRoot, relScript), ...args], {
    cwd: repoRoot,
    encoding: 'utf8'
  });
}

describe('CLI verification scripts fail-closed behavior (R8)', () => {
  it('parseVerifyExamplesArgs accepts valid targets and rejects typos, empties, and unknown flags', () => {
    expect(parseVerifyExamplesArgs([])).toEqual(VALID_EXAMPLE_TARGETS);
    expect(parseVerifyExamplesArgs(['--only=vue-nuxt'])).toEqual(['vue-nuxt']);
    expect(parseVerifyExamplesArgs(['--only=react-next,svelte-kit'])).toEqual([
      'react-next',
      'svelte-kit'
    ]);

    expect(() => parseVerifyExamplesArgs(['--only=typo'])).toThrow(/Unknown example target "typo"/);
    expect(() => parseVerifyExamplesArgs(['--only='])).toThrow(/Invalid empty "--only=" flag/);
    expect(() => parseVerifyExamplesArgs(['--unknown'])).toThrow(/Unknown argument "--unknown"/);
    expect(() => parseVerifyExamplesArgs(['react-next'])).toThrow(/Unknown argument "react-next"/);
  });

  it('verify-examples.mjs exits non-zero immediately on invalid --only or unknown flags', () => {
    const typo = runNodeScript('scripts/verify-examples.mjs', ['--only=react-nxt']);
    expect(typo.status).not.toBe(0);
    expect(`${typo.stdout}\n${typo.stderr}`).toMatch(/Unknown example target "react-nxt"/);

    const empty = runNodeScript('scripts/verify-examples.mjs', ['--only=']);
    expect(empty.status).not.toBe(0);
    expect(`${empty.stdout}\n${empty.stderr}`).toMatch(/Invalid empty "--only=" flag/);

    const unknown = runNodeScript('scripts/verify-examples.mjs', ['--nope']);
    expect(unknown.status).not.toBe(0);
    expect(`${unknown.stdout}\n${unknown.stderr}`).toMatch(/Unknown argument "--nope"/);
  });

  it('assertPortAvailable fails loudly on occupied port without killing the owning listener', async () => {
    const blocker = net.createServer();
    await new Promise<void>((resolve, reject) => {
      blocker.once('error', reject);
      blocker.listen(0, '127.0.0.1', () => {
        resolve();
      });
    });
    const addr = blocker.address();
    expect(addr && typeof addr === 'object').toBe(true);
    const occupiedPort = typeof addr === 'object' && addr ? addr.port : 0;

    try {
      await expect(assertPortAvailable(occupiedPort)).rejects.toThrow(
        /already occupied|Refusing to reuse or terminate/
      );
      // 确认占位服务器依然健在，未被误杀
      expect(blocker.listening).toBe(true);
    } finally {
      await new Promise<void>((resolve) => {
        blocker.close(() => {
          resolve();
        });
      });
    }

    // 释放后立即可用
    await expect(assertPortAvailable(occupiedPort)).resolves.toBeUndefined();
  });

  it('all no-argument checks reject unknown CLI flags', () => {
    for (const script of [
      'scripts/verify-docs.mjs',
      'scripts/verify-repo.mjs',
      'scripts/verify-rules.mjs',
      'scripts/verify-fixtures.mjs',
      'scripts/verify-skills.mjs',
      'scripts/check-release-readiness.mjs'
    ]) {
      const res = runNodeScript(script, ['--unexpected-flag']);
      expect(res.status, `${script} must exit non-zero on unknown flag`).not.toBe(0);
      expect(`${res.stdout}\n${res.stderr}`).toMatch(/Unknown CLI argument/);
    }
  }, 60_000);
});

it('installs and caches the isolated framework dependencies before CI runs the core checks', () => {
  const workflow = parse(
    fs.readFileSync(path.join(repoRoot, '.github/workflows/verify.yml'), 'utf8')
  ) as {
    jobs: Record<
      string,
      { steps: { run?: string; with?: { 'cache-dependency-path'?: string } }[] }
    >;
  };
  const steps = workflow.jobs['verify-core']!.steps;
  const verify = steps.findIndex((step) => step.run?.trim() === 'npm run verify');
  expect(verify).toBeGreaterThan(0);
  const setup = steps.slice(0, verify);
  const commands = setup.flatMap((step) => step.run?.trim().split('\n') ?? []);
  const locks = setup.flatMap(
    (step) => step.with?.['cache-dependency-path']?.trim().split('\n') ?? []
  );
  // Doc examples use React and Vue. The fixture verifier imports Angular and Svelte lint configs.
  for (const target of VALID_EXAMPLE_TARGETS) {
    expect(commands).toContain(`npm --prefix examples/${target} ci`);
    expect(locks).toContain(`examples/${target}/package-lock.json`);
  }
});

it('boots ci:all without any package resolution and propagates the first failed npm ci', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mfg-bootstrap-'));
  try {
    fs.cpSync(path.join(repoRoot, 'scripts'), path.join(dir, 'scripts'), { recursive: true });
    // Refuse even a parent node_modules. A local npm stub cannot trigger real installs.
    fs.writeFileSync(
      path.join(dir, 'builtins.mjs'),
      `
      import { registerHooks } from 'node:module';
      registerHooks({resolve(specifier, context, next) {
        const result = next(specifier, context);
        if (result.url.includes('/node_modules/')) throw Error('package loaded before npm ci');
        return result;
      }});
    `
    );
    const win = process.platform === 'win32';
    fs.writeFileSync(
      path.join(dir, win ? 'npm.cmd' : 'npm'),
      win ? '@exit /b 23\r\n' : '#!/bin/sh\nexit 23\n',
      { mode: 0o755 }
    );
    const run = (...args: string[]) =>
      spawnSync(process.execPath, ['--import', './builtins.mjs', 'scripts/ci-all.mjs', ...args], {
        cwd: dir,
        encoding: 'utf8',
        env: {
          PATH: win
            ? [dir, path.join(process.env.SystemRoot!, 'System32')].join(path.delimiter)
            : dir,
          ...(win ? { SystemRoot: process.env.SystemRoot, PATHEXT: '.COM;.EXE;.BAT;.CMD' } : {})
        }
      });
    const bad = run('--only=typo');
    expect(bad.status).toBe(1);
    expect(bad.stderr).toContain('Usage:');
    expect(bad.stdout).not.toContain('npm ci');
    const result = run();
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/ci:all:root.*npm ci.*23/);
    expect(result.stdout).not.toContain('ci:all:site');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('exactOptionalPropertyTypes 基线（FE-TS-004）', () => {
  it('根配置、夹具配置、各框架样板与下游基座均启用 exactOptionalPropertyTypes', () => {
    const configs = [
      'tsconfig.json',
      'tsconfig.fixtures.json',
      'examples/react-next/tsconfig.json',
      'examples/angular/tsconfig.json',
      'examples/vue-nuxt/tsconfig.json',
      'examples/svelte-kit/tsconfig.json',
      'downstream/tsconfig.base.json'
    ];
    for (const rel of configs) {
      const parsed = JSON.parse(fs.readFileSync(path.join(repoRoot, rel), 'utf8')) as {
        compilerOptions?: { exactOptionalPropertyTypes?: boolean };
      };
      expect(parsed.compilerOptions?.exactOptionalPropertyTypes, rel).toBe(true);
    }
  });
});
