import { describe, expect, it } from 'vitest';
import { checkSourceUrl } from '../../scripts/verify-sources-online.mjs';

const source = {
  key: 'fixture',
  url: 'https://example.test/document.html#section'
};

describe('online source verification', () => {
  it('strips fragments, retries a transient failure and records attempts', async () => {
    const requests: URL[] = [];
    let calls = 0;
    const result = await checkSourceUrl(source, {
      fetchImpl: async (url) => {
        requests.push(url instanceof URL ? url : new URL(url.toString()));
        calls += 1;
        if (calls === 1) return { status: 503, url: 'https://example.test/document.html' };
        return { status: 200, url: 'https://example.test/final' };
      },
      sleep: async () => undefined
    });

    expect(result).toMatchObject({
      ok: true,
      status: 200,
      attempts: 2,
      requestUrl: 'https://example.test/document.html',
      finalUrl: 'https://example.test/final'
    });
    expect(requests).toHaveLength(2);
    expect(requests[0]?.hash).toBe('');
  });

  it('keeps a hard 404 failure without retrying', async () => {
    let calls = 0;
    const result = await checkSourceUrl(source, {
      fetchImpl: async () => {
        calls += 1;
        return { status: 404, url: 'https://example.test/document.html' };
      },
      sleep: async () => undefined
    });

    expect(result).toMatchObject({ ok: false, status: 404, attempts: 1 });
    expect(calls).toBe(1);
  });
});
