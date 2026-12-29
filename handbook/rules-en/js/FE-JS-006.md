## Requirements

Calendar dates such as birthdays are passed as the agreed calendar fields and must not be converted into a midnight instant without cause. The instant of a transaction is passed as a time with `Z` or an explicit offset; when a timestamp is used, state whether it is in seconds or milliseconds. When querying by store date, make the store time zone explicit and use a half-open interval, [start of day, start of next day) in the store's zone; a daylight-saving transition day is then naturally 23 or 25 hours, so do not derive it from a fixed 24 hours.

If a future appointment is fulfilled by local clock time, retain both the local date-time and the agreed time zone. For times skipped or repeated during a daylight-saving transition, reject them or have the user confirm, according to business rules. Do not compute each local calendar day as a fixed 24 hours.

## Rationale and typical failure consequences

Once the same `2026-01-01` is parsed as UTC midnight, it displays as the previous year in Los Angeles. If the server and the client each take their own machine's default time zone, the same record can also fall into different date groups.

## Positive example

```js
// Validate a calendar date before binding it: accept it only if the format is right and it is a real calendar date
export function parseCalendarDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new TypeError('日期须为 YYYY-MM-DD');
  const [y, m, d] = text.split('-').map(Number);
  // Avoid Date.UTC(y, ...): years 0-99 would be mapped to 1900-1999
  const probe = new Date(0);
  probe.setUTCFullYear(y, m - 1, d);
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('不是真实日历日');
  }
  return text;
}
export const birthday = parseCalendarDate('2026-01-01'); // Validated, then bound directly to the date control

// Future appointment with a time zone: keep the local wall-clock time plus the agreed zone; do not pre-convert to a fixed-offset instant
export const appointment = {
  localDateTime: '2026-03-08T03:30:00', // A valid time, after the daylight-saving jump
  timeZone: 'America/New_York'
};
// Check before the booking is honored: a nonexistent time (such as 02:30 that day, skipped by the
// 02:00→03:00 jump) must be rejected, or the user asked to pick another time; for a repeated time
// (autumn fall-back) the user must choose the offset. Never silently convert using one offset.
// validateZonedTime is injected from a time-zone library / the server and returns
// 'exists' / 'nonexistent' / 'ambiguous'.
export function assertAppointmentTime(candidate, validateZonedTime) {
  if (validateZonedTime(candidate) !== 'exists') {
    throw new RangeError('当地时刻不存在或重复，须用户确认');
  }
  return candidate;
}
const localDay = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'long'
});
export const bookedDay = localDay.format(new Date('2025-12-31T16:30:00Z'));
```

The errors distinguish an invalid date format (expected YYYY-MM-DD), a nonexistent calendar date, and a missing or ambiguous local time that needs the user’s confirmation.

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

The static selector blocks `new Date` calls with date-only string literals and has positive/negative fixtures under `fixtures/lint/`. This repository has not run an actual appointment flow across time zones. The runtime environment and the business time zone need to be controlled and checked separately.
