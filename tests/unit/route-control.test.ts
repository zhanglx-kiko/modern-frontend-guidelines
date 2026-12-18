import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  createClientAbortTracker,
  fulfillControlledRoute,
  type PageEventsLike,
  type RequestLike,
  type ResponseLike,
  type RouteLike
} from '../e2e/route-control.js';

function createFakePageEvents() {
  const requestFailedListeners: Array<(req: RequestLike) => void> = [];
  const responseListeners: Array<(res: ResponseLike) => void> = [];

  const page: PageEventsLike = {
    on(event, listener) {
      if (event === 'requestfailed') {
        requestFailedListeners.push(listener as (req: RequestLike) => void);
      } else {
        responseListeners.push(listener as (res: ResponseLike) => void);
      }
    }
  };

  return {
    page,
    emitRequestFailed(req: RequestLike) {
      for (const fn of requestFailedListeners) fn(req);
    },
    emitResponse(res: ResponseLike) {
      for (const fn of responseListeners) fn(res);
    }
  };
}

describe('R3 strict Playwright route control — must never swallow test errors as client aborts', () => {
  it('propagates rule JSON file read failures instead of swallowing them as client abort', async () => {
    const { page } = createFakePageEvents();
    const tracker = createClientAbortTracker(page);
    const routeErrors: Error[] = [];
    const req: RequestLike = {
      url: () => 'http://127.0.0.1:4173/rules/FE-GHOST.json',
      failure: () => null
    };
    const route: RouteLike = {
      request: () => req,
      fulfill: async () => undefined
    };

    await expect(
      fulfillControlledRoute({
        route,
        waitRelease: Promise.resolve(),
        buildPayload: () => ({
          status: 200,
          contentType: 'application/json',
          body: fs.readFileSync('nonexistent-file-for-r3-negative-test.json', 'utf8')
        }),
        tracker,
        onRouteError: (err) => routeErrors.push(err)
      })
    ).rejects.toThrow(/ENOENT/);
    expect(routeErrors).toHaveLength(1);
  });

  it('propagates ordinary payload construction exceptions instead of masking them as client abort', async () => {
    const { page } = createFakePageEvents();
    const tracker = createClientAbortTracker(page);
    const routeErrors: Error[] = [];
    const req: RequestLike = {
      url: () => 'http://127.0.0.1:4173/rules/FE-HTML-001.json',
      failure: () => null
    };
    const route: RouteLike = {
      request: () => req,
      fulfill: async () => undefined
    };

    await expect(
      fulfillControlledRoute({
        route,
        waitRelease: Promise.resolve(),
        buildPayload: () => {
          throw new Error('INJECTED_PAYLOAD_CONSTRUCTION_FAILURE');
        },
        tracker,
        onRouteError: (err) => routeErrors.push(err)
      })
    ).rejects.toThrow('INJECTED_PAYLOAD_CONSTRUCTION_FAILURE');
    expect(routeErrors).toHaveLength(1);
  });

  it('propagates route.fulfill errors when no client abort evidence exists', async () => {
    const { page } = createFakePageEvents();
    const tracker = createClientAbortTracker(page);
    const routeErrors: Error[] = [];
    const req: RequestLike = {
      url: () => 'http://127.0.0.1:4173/rules/FE-HTML-001.json',
      failure: () => null
    };
    const route: RouteLike = {
      request: () => req,
      fulfill: async () => {
        throw new Error('INJECTED_UNRELATED_ROUTE_ERROR');
      }
    };

    await expect(
      fulfillControlledRoute({
        route,
        waitRelease: Promise.resolve(),
        buildPayload: () => ({ status: 200, contentType: 'application/json', body: '{}' }),
        tracker,
        onRouteError: (err) => routeErrors.push(err),
        abortEvidenceTimeoutMs: 50
      })
    ).rejects.toThrow('INJECTED_UNRELATED_ROUTE_ERROR');
    expect(routeErrors).toHaveLength(1);
  });

  it('accepts client cancellation ONLY when real client requestfailed ERR_ABORTED evidence is observed', async () => {
    const { page, emitRequestFailed } = createFakePageEvents();
    const tracker = createClientAbortTracker(page);
    const routeErrors: Error[] = [];
    const events: string[] = [];
    const req: RequestLike = {
      url: () => 'http://127.0.0.1:4173/rules/FE-HTML-001.json',
      failure: () => ({ errorText: 'net::ERR_ABORTED' })
    };
    const route: RouteLike = {
      request: () => req,
      fulfill: async () => {
        emitRequestFailed(req);
        throw new Error('Route is already handled');
      }
    };

    const outcome = await fulfillControlledRoute({
      route,
      waitRelease: Promise.resolve(),
      buildPayload: () => ({ status: 200, contentType: 'application/json', body: '{}' }),
      tracker,
      onEvent: (e) => events.push(e),
      onRouteError: (err) => routeErrors.push(err)
    });

    expect(outcome).toBe('aborted-by-client');
    expect(events).toEqual(['aborted-by-client']);
    expect(routeErrors).toEqual([]);
  });
});
