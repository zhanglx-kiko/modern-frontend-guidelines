/**
 * R3 严格受控路由拦截辅助模块：
 * - 严格区分“读取/构造响应数据失败”“与客户端取消无关的路由异常”与“具备真实客户端取消证据的预期中止”；
 * - 绝不通过宽泛 catch 把测试代码自身错误吞掉伪装成客户端已中止。
 */

export interface RequestLike {
  url(): string;
  failure(): { errorText: string } | null;
}

export interface ResponseLike {
  request(): RequestLike;
  status(): number;
}

export interface RouteLike {
  request(): RequestLike;
  fulfill(options: { status: number; contentType: string; body: string }): Promise<void>;
}

export interface PageEventsLike {
  on(event: 'requestfailed', listener: (request: RequestLike) => void): unknown;
  on(event: 'response', listener: (response: ResponseLike) => void): unknown;
}

export interface ControlledPayload {
  readonly status: number;
  readonly contentType: string;
  readonly body: string;
}

export interface ClientAbortTracker {
  isAborted(request: RequestLike): boolean;
  wasResponseObserved(request: RequestLike): boolean;
  waitForAbortEvidence(request: RequestLike, timeoutMs?: number): Promise<boolean>;
}

const CLIENT_ABORT_TEXT_RE = /ERR_ABORTED|NS_BINDING_ABORTED|abort|cancel/i;

export function isClientAbortFailureText(errorText: string | undefined): boolean {
  return typeof errorText === 'string' && CLIENT_ABORT_TEXT_RE.test(errorText);
}

/**
 * 监听浏览器真实发生的 requestfailed 与 response 事件，为每条 Request 建立可核验的客户端取消/送达证据。
 */
export function createClientAbortTracker(page: PageEventsLike): ClientAbortTracker {
  const abortedRequests = new WeakSet<RequestLike>();
  const observedResponses = new WeakSet<RequestLike>();
  const abortWaiters = new Map<RequestLike, Array<() => void>>();

  page.on('requestfailed', (request) => {
    const failureText = request.failure()?.errorText;
    if (isClientAbortFailureText(failureText)) {
      abortedRequests.add(request);
      const waiters = abortWaiters.get(request);
      if (waiters) {
        abortWaiters.delete(request);
        for (const notify of waiters) {
          notify();
        }
      }
    }
  });

  page.on('response', (response) => {
    observedResponses.add(response.request());
  });

  return {
    isAborted(request: RequestLike): boolean {
      return abortedRequests.has(request);
    },
    wasResponseObserved(request: RequestLike): boolean {
      return observedResponses.has(request);
    },
    waitForAbortEvidence(request: RequestLike, timeoutMs = 1500): Promise<boolean> {
      if (abortedRequests.has(request)) {
        return Promise.resolve(true);
      }
      return new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => {
          const list = abortWaiters.get(request);
          if (list) {
            const next = list.filter((fn) => fn !== onAborted);
            if (next.length > 0) abortWaiters.set(request, next);
            else abortWaiters.delete(request);
          }
          resolve(abortedRequests.has(request));
        }, timeoutMs);

        const onAborted = (): void => {
          clearTimeout(timer);
          resolve(true);
        };

        const existing = abortWaiters.get(request) ?? [];
        existing.push(onAborted);
        abortWaiters.set(request, existing);
      });
    }
  };
}

export interface FulfillControlledRouteOptions {
  readonly route: RouteLike;
  readonly waitRelease: Promise<void>;
  readonly buildPayload: () => ControlledPayload;
  readonly tracker: ClientAbortTracker;
  readonly onEvent?: (outcome: 'fulfilled' | 'aborted-by-client') => void;
  readonly onRouteError: (error: Error) => void;
  readonly abortEvidenceTimeoutMs?: number;
}

/**
 * 确定性路由放行控制：
 * 1. 先在任何取消 catch 之外执行 buildPayload()，确保读文件或数据构造异常永远直接暴露并令测试失败；
 * 2. 等待测试闸门 waitRelease；
 * 3. 仅当已观察到浏览器侧对该精确 Request 的真实取消证据（requestfailed ERR_ABORTED）时，才接受预期取消；
 *    一切无关路由异常均通过 onRouteError 记录并原样重新抛出。
 */
export async function fulfillControlledRoute({
  route,
  waitRelease,
  buildPayload,
  tracker,
  onEvent,
  onRouteError,
  abortEvidenceTimeoutMs = 1500
}: FulfillControlledRouteOptions): Promise<'fulfilled' | 'aborted-by-client'> {
  let payload: ControlledPayload;
  try {
    payload = buildPayload();
  } catch (error) {
    const wrapped =
      error instanceof Error ? error : new Error(`Route payload build failed: ${String(error)}`);
    onRouteError(wrapped);
    throw wrapped;
  }

  await waitRelease;

  const request = route.request();
  if (tracker.isAborted(request)) {
    onEvent?.('aborted-by-client');
    return 'aborted-by-client';
  }

  try {
    await route.fulfill({
      status: payload.status,
      contentType: payload.contentType,
      body: payload.body
    });
    onEvent?.('fulfilled');
    return 'fulfilled';
  } catch (error) {
    const hasClientAbortEvidence = await tracker.waitForAbortEvidence(
      request,
      abortEvidenceTimeoutMs
    );
    if (hasClientAbortEvidence) {
      onEvent?.('aborted-by-client');
      return 'aborted-by-client';
    }
    const wrapped =
      error instanceof Error
        ? error
        : new Error(`Unexpected route.fulfill error without client abort: ${String(error)}`);
    onRouteError(wrapped);
    throw wrapped;
  }
}
