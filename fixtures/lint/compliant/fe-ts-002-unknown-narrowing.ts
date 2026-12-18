export interface ParsedStatus {
  readonly code: number;
  readonly label: string;
}

export function parseStatusFromUnknown(input: unknown): ParsedStatus {
  if (typeof input !== 'object' || input === null) {
    throw new TypeError('Status payload must be an object');
  }
  const record = input as Record<string, unknown>;
  if (typeof record.code !== 'number' || typeof record.label !== 'string') {
    throw new TypeError('Status payload missing required fields');
  }
  return { code: record.code, label: record.label };
}
