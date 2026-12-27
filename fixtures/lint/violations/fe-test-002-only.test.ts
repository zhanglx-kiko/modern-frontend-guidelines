declare const it: { (n: string, f: () => void): void; only: (n: string, f: () => void) => void };
declare const test: { describe: { only: (n: string, f: () => void) => void } };
it.only('focused', () => {});
test.describe.only('suite', () => {});

export {};
