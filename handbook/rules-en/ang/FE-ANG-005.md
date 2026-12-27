## Requirements

When only the latest read is needed, hand every input to `switchMap`, including clearing. If the product requires revoking the old query as soon as the input changes, the request can be initiated with a delay inside the new inner stream. Handle this attempt's failure within that stream, passing waiting, empty, failure, and loaded states as data. Place the destroy binding after the switching operation, so in-flight inner subscriptions are released together with it.

When the same cold request stream has multiple subscribers, requests may be sent multiple times. The component can subscribe only once and save the result in a signal for template reuse.

## Rationale and typical failure consequences

Filtering out empty strings before switching means clearing cannot cancel the old request. Placing `catchError` at the outermost layer and returning a one-shot result ends the entire input subscription after the first failure. The screen still accepts input, but the network panel shows no new queries.

## Positive example

The fields are placed in the component injection context (fragment: imports omitted; `HttpClient`/`inject`/`signal`/`Subject` and RxJS operators are imported as the project actually does). `parseRows` performs runtime validation on `unknown` and throws on failure. `SearchState` distinguishes idle, loading, failure, and loaded; a loaded empty array means no matches. `startWith(loading)` makes the loading state display already during the debounce wait, which is this example's intentional behavior; if the product requires showing loading only after debouncing, `startWith` must be moved after the delay and the verification method updated in sync.

```ts
type SearchState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; rows: readonly unknown[] };
declare function parseRows(raw: unknown): readonly unknown[];

private readonly http = inject(HttpClient);
private readonly terms = new Subject<string>();
private readonly writableState = signal<SearchState>({ kind: 'idle' });
readonly state = this.writableState.asReadonly(); // read-only outward; write access does not leak (with FE-ANG-001)

constructor() {
  this.terms.pipe(
    switchMap((text): Observable<SearchState> => {
      const q = text.trim();
      if (!q) return of({ kind: 'idle' } as const);
      return timer(200).pipe(
        switchMap(() =>
          this.http.get<unknown>('/api/stock', { params: { q } }).pipe(timeout(8000))
        ),
        map((raw) => ({ kind: 'ready', rows: parseRows(raw) } as const)),
        catchError(() => of({ kind: 'error' } as const)),
        startWith({ kind: 'loading' } as const)
      );
    }),
    takeUntilDestroyed()
  ).subscribe((next) => this.writableState.set(next));
}

search(text: string): void {
  this.terms.next(text);
}
```

## Negative example

```ts
this.terms
  .pipe(
    filter((q) => q.trim().length > 0),
    switchMap((q) => this.http.get('/api/stock', { params: { q } })),
    catchError(() => of([])),
    takeUntilDestroyed()
  )
  .subscribe((rows) => this.show(rows));
```

## Exceptions and non-applicability

If the product wants the most recently confirmed result to remain displayed while the user types, label clearly which conditions it corresponds to. Parallel uploads, payments, and saves must not rely solely on subscription switching to determine whether the operation completed. Both durations in the example must be determined according to the actual service budget.

## Verification and coverage boundaries

Use a virtual clock to trigger request A, clear the input, and immediately check that A is cancelled and the interface is idle. Trigger B and return 500, retry with the same B input and return an empty array; a new request and the no-match state should be visible. Finally, destroy during C's read and confirm C is cancelled. Verifying only that no error occurs after component destruction cannot prove cancellation took effect.
