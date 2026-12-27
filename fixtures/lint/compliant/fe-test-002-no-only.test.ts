declare const it: (name: string, fn: () => void) => void;
declare const describe: (name: string, fn: () => void) => void;
describe('suite', () => {
  it('runs', () => {});
});

export {};
