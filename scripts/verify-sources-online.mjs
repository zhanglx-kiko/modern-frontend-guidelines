import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const { handbookVersion } = JSON.parse(
  fs.readFileSync(path.join(repoRoot, 'handbook', 'chapters.json'), 'utf8')
);
const defaultTimeoutMs = 20_000;
const defaultConcurrency = 2;
const defaultAttempts = 3;
const defaultRetryDelayMs = 500;

/** @typedef {{ status: number, url: string }} FetchResponseLike */
/** @typedef {(input: string | URL | Request, init?: RequestInit) => Promise<FetchResponseLike>} FetchImplementation */

function loadExternalSources(rootDir) {
  const file = path.join(rootDir, 'handbook', 'sources.json');
  const registry = JSON.parse(fs.readFileSync(file, 'utf8'));
  return registry.sources.filter((source) => source.type !== 'LX');
}

export function isRetryableStatus(status) {
  return (
    status === 403 ||
    status === 408 ||
    status === 425 ||
    status === 429 ||
    (status >= 500 && status < 600)
  );
}

const wait = (delayMs) => new Promise((resolve) => setTimeout(resolve, delayMs));

/**
 * @param {{ timeoutMs?: number, attempts?: number, retryDelayMs?: number, fetchImpl?: FetchImplementation, sleep?: (delayMs: number) => Promise<void> }} [options]
 */
export async function checkSourceUrl(source, options = {}) {
  const {
    timeoutMs = defaultTimeoutMs,
    attempts = defaultAttempts,
    retryDelayMs = defaultRetryDelayMs,
    fetchImpl = fetch,
    sleep = wait
  } = options;
  const target = new URL(source.url);
  target.hash = '';
  const maxAttempts = Math.max(1, attempts);
  let lastResult;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetchImpl(target, {
        method: 'GET',
        redirect: 'follow',
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
          'user-agent': `modern-frontend-guidelines-source-check/${handbookVersion}`
        }
      });
      lastResult = {
        key: source.key,
        url: source.url,
        requestUrl: target.href,
        finalUrl: response.url,
        status: response.status,
        ok: response.status >= 200 && response.status < 400,
        attempts: attempt
      };
      if (lastResult.ok || !isRetryableStatus(response.status) || attempt === maxAttempts) {
        return lastResult;
      }
    } catch (error) {
      lastResult = {
        key: source.key,
        url: source.url,
        requestUrl: target.href,
        finalUrl: null,
        status: null,
        ok: false,
        attempts: attempt,
        error: error instanceof Error ? error.message : String(error)
      };
      if (attempt === maxAttempts) return lastResult;
    }
    await sleep(retryDelayMs * 2 ** (attempt - 1));
  }

  return lastResult;
}

export async function verifySourcesOnline(
  rootDir = repoRoot,
  {
    concurrency = defaultConcurrency,
    timeoutMs = defaultTimeoutMs,
    attempts = defaultAttempts
  } = {}
) {
  const sources = loadExternalSources(rootDir);
  const results = [];
  let nextIndex = 0;

  async function worker() {
    while (true) {
      const index = nextIndex++;
      if (index >= sources.length) return;
      results[index] = await checkSourceUrl(sources[index], { timeoutMs, attempts });
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(Math.max(1, concurrency), sources.length) }, () => worker())
  );
  return results;
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const jsonArg = args.find((arg) => arg.startsWith('--json='));
  const unknown = args.filter((arg) => !arg.startsWith('--json='));
  if (unknown.length > 0) {
    console.error(
      `Unknown argument(s): ${unknown.join(' ')}. Usage: npm run verify:sources:online -- --json=path`
    );
    process.exit(1);
  }

  const results = await verifySourcesOnline();
  for (const result of results) {
    const target = result.finalUrl ?? result.requestUrl;
    const detail = result.error ? `error=${result.error}` : `status=${result.status}`;
    console.log(
      `${result.ok ? 'PASS' : 'FAIL'}\t${result.key}\tattempts=${result.attempts}\t${detail}\t${target}`
    );
  }

  if (jsonArg) {
    const output = path.resolve(repoRoot, jsonArg.slice('--json='.length));
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(
      output,
      `${JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2)}\n`
    );
  }

  const failed = results.filter((result) => !result.ok);
  console.log(
    `Checked ${results.length} external source URLs: ${results.length - failed.length} passed, ${failed.length} failed.`
  );
  if (failed.length > 0) process.exit(1);
}
