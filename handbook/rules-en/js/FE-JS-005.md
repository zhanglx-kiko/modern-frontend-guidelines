## Requirements

First determine the currency, the minor unit, the rounding method, and the rounding stage. When integer minor units are used, inputs, intermediate values, and results must all stay within the safe range. Where tax rates, apportionment, or out-of-range amounts are involved, use an exact decimal implementation or server-side computation as agreed. Display-rounded text must not flow back into pricing.

Long identifiers that do not participate in computation must be strings from the start of transmission. Converting to `Number` first and then trying to recover precision with a string or `BigInt` is prohibited.

## Rationale and typical failure consequences

Binary floating point cannot exactly represent many decimal fractions. `0.1 + 0.2 === 0.3` evaluates to false, and displaying two decimal places does not repair the original computation. If two different order numbers merge into the same number during parsing, even selecting a record can go wrong.

## Positive example

```js
// Same currency; the API already expresses each unit price in integer cents.
export function lineTotalCents(priceCents, quantity) {
  if (
    !Number.isSafeInteger(priceCents) ||
    priceCents < 0 ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    throw new RangeError('invalid line');
  }
  const total = priceCents * quantity;
  if (!Number.isSafeInteger(total)) throw new RangeError('total out of range');
  return total;
}
```

## Negative example

```js
export function toLine(orderId, yuan) {
  return { id: Number(orderId), cents: Math.trunc(yuan * 100) };
}
// '9007199254740993' becomes indistinguishable from the previous ID, and 0.29 yuan may end up as only 28 cents.
```

## Exceptions and non-applicability

Approximate values may be used for display-only trend charts. Estimates should be clearly labeled; settlement, validation, and submission still follow the authoritative result at the agreed precision.

## Verification and coverage boundaries

Check that 29 cents times 3 gives 87 cents, and that the maximum safe integer times 2 is rejected. Round-trip adjacent large identifiers once and confirm the strings match digit by digit.

The `no-loss-of-precision` static check flags numeric literals that lose precision when converted to JavaScript `Number`; it does not reject every literal above `Number.MAX_SAFE_INTEGER`. Positive/negative fixtures are under `fixtures/lint/`. This repository has not verified any payment implementation. The example covers only integer multiplication within a single currency, and monetary policies still require review.
