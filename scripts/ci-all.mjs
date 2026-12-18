import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORMAL_PACKAGE_DIRS } from './lib/package-dirs.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function runCiForDir(relDir) {
  const label = relDir === '.' ? 'root' : relDir;
  const cwd = relDir ? path.join(repoRoot, relDir) : repoRoot;
  console.log(`\n▶ [ci:all:${label}] npm ci`);
  const cmd = process.platform === 'win32' ? 'cmd.exe' : 'npm';
  const args = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm', 'ci'] : ['ci'];
  const res = spawnSync(cmd, args, {
    cwd,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NUXT_TELEMETRY_DISABLED: '1' },
    stdio: 'inherit'
  });
  if (res.error) {
    throw new Error(`[ci:all:${label}] Failed to spawn npm: ${res.error.message}`);
  }
  if (res.status !== 0) {
    throw new Error(`[ci:all:${label}] "npm ci" exited with code ${res.status}`);
  }
}

function main() {
  const extraArgs = process.argv.slice(2);
  if (extraArgs.length > 0) {
    throw new Error(`Unknown argument(s): ${extraArgs.join(' ')}. Usage: npm run ci:all`);
  }
  for (const relDir of FORMAL_PACKAGE_DIRS) {
    runCiForDir(relDir);
  }
  console.log(
    `\n✓ Clean "npm ci" completed sequentially across all ${FORMAL_PACKAGE_DIRS.length} projects.`
  );
}

try {
  main();
} catch (error) {
  console.error('ci:all FAILED:', error instanceof Error ? error.message : String(error));
  process.exit(1);
}
