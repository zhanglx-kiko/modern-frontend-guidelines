## Requirements

Calendar dates such as birthdays are passed as the agreed calendar fields and must not be converted into a midnight instant without cause. The instant of a transaction is passed as a time with `Z` or an explicit offset; when a timestamp is used, state whether it is in seconds or milliseconds. When querying by store date, make the store time zone and the start/end boundaries explicit.

If a future appointment is fulfilled by local clock time, retain both the local date-time and the agreed time zone. For times skipped or repeated during a daylight-saving transition, reject them or have the user confirm, according to business rules. Do not compute each local calendar day as a fixed 24 hours.

## Rationale and typical failure consequences

Once the same `2026-01-01` is parsed as UTC midnight, it displays as the previous year in Los Angeles. If the server and the client each take their own machine's default time zone, the same record can also fall into different date groups.

## Positive example

```js
// Validate a calendar date before binding it: accept only if both the format and the actual calendar day are valid
export function parseCalendarDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new TypeError('日期须为 YYYY-MM-DD');
  const [y, m, d] = text.split('-').map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('不是真实日历日');
  }
  return text;
}
export const birthday = parseCalendarDate('2026-01-01'); // Bind directly to the date control after validation

// Future appointment with a time zone: keep the local wall-clock time plus the agreed zone; do not pre-convert to a fixed-offset instant
export const appointment = {
  localDateTime: '2026-03-08T02:30:00',
  timeZone: 'America/New_York'
};
// Validate before fulfillment: that time does not exist in the local daylight-saving jump (02:00→03:00),
// so reject it or ask the user to confirm a new time; for a repeated time (autumn fall-back) the user must choose the offset,
// never silently convert using one offset. Implement the check with a time-zone library / on the server, with test samples kept.
const localDay = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'long'
});
export const bookedDay = localDay.format(new Date('2025-12-31T16:30:00Z'));
```

## Negative example

```js
export const birthday = new Date('2026-01-01').toLocaleDateString('en-US', {
  timeZone: 'America/Los_Angeles'
}); // 12/31/2025
export const bookedAt = Date.parse('2026-01-01T00:30:00'); // Depends on the machine it runs on
```

## Exceptions and non-applicability

The default time zone may be used when the product requires display in device local time. Label the display semantics, and avoid re-parsing display text into query conditions.

## Verification and coverage boundaries

Set the client time zone to UTC and to Los Angeles respectively; the birthday should always be January 1, and the Shanghai business day in the example should also be January 1, 2026.

This repository has not run an actual appointment flow across time zones; the runtime environment and the business time zone need to be controlled and checked separately.
